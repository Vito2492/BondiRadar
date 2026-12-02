#!/usr/bin/env node
/**
 * Importador oficial de GTFS estático (BA Data / API Transporte GCBA) -> data/gtfs-lines.json
 *
 * Uso:
 *   1) Con un archivo ZIP descargado de https://data.buenosaires.gob.ar/dataset/colectivos-gtfs :
 *      node scripts/import-gtfs.js C:\ruta\al\colectivos-gtfs.zip
 *   2) Con una carpeta ya descomprimida (routes.txt, trips.txt, shapes.txt, stops.txt, stop_times.txt):
 *      node scripts/import-gtfs.js C:\ruta\a\carpeta-gtfs
 *   3) Sin argumentos: intenta descargar automáticamente usando GCBA_CLIENT_ID / GCBA_CLIENT_SECRET del .env
 *
 * Nota: el GTFS oficial de CABA/AMBA trae un stop_times.txt de ~1,4 GB. Por eso este importador
 * lee los archivos en streaming (línea por línea) y nunca carga un archivo entero en memoria.
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import readline from 'node:readline';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OUTPUT_PATH = path.join(ROOT, 'data', 'gtfs-lines.json');
const ANDROID_ASSET_PATH = path.join(ROOT, 'android-native', 'app', 'src', 'main', 'assets', 'gtfs-lines.json');
const ENV_PATH = path.join(ROOT, '.env');

function loadEnv() {
  if (!fs.existsSync(ENV_PATH)) return;
  for (const raw of fs.readFileSync(ENV_PATH, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const k = line.slice(0, eq).trim();
    const v = line.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (k && !(k in process.env)) process.env[k] = v;
  }
}

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

/**
 * Recorre un CSV de GTFS línea por línea y llama onRow(obj) con cada fila.
 * No carga el archivo entero en memoria, así que soporta stop_times.txt de más de 1 GB.
 */
async function streamCsv(filePath, onRow, label) {
  if (!fs.existsSync(filePath)) return 0;
  const bytes = fs.statSync(filePath).size;
  if (label && bytes > 50 * 1024 * 1024) {
    console.log(`   leyendo ${label} (${(bytes / 1024 / 1024).toFixed(0)} MB)...`);
  }
  const rl = readline.createInterface({
    input: fs.createReadStream(filePath, { encoding: 'utf8' }),
    crlfDelay: Infinity
  });
  let headers = null;
  let count = 0;
  for await (const rawLine of rl) {
    const line = headers === null ? rawLine.replace(/^\uFEFF/, '') : rawLine;
    if (!line.trim()) continue;
    const cols = parseCsvLine(line);
    if (headers === null) {
      headers = cols.map((h) => h.trim());
      continue;
    }
    const obj = {};
    for (let j = 0; j < headers.length; j++) {
      obj[headers[j]] = (cols[j] ?? '').trim();
    }
    onRow(obj);
    count++;
  }
  return count;
}

async function readCsvAll(filePath, label) {
  const rows = [];
  await streamCsv(filePath, (r) => rows.push(r), label);
  return rows;
}

// Reduce puntos excesivos de un shape para que el mapa en Android vuele (máx ~90 puntos por sentido)
function simplifyPath(points, maxPoints = 90) {
  if (points.length <= maxPoints) return points;
  const step = (points.length - 1) / (maxPoints - 1);
  const out = [];
  for (let i = 0; i < maxPoints - 1; i++) {
    out.push(points[Math.round(i * step)]);
  }
  out.push(points[points.length - 1]);
  return out;
}

function extractZip(zipPath, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  if (process.platform === 'win32') {
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      `Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${destDir.replace(/'/g, "''")}' -Force`
    ]);
  } else {
    execFileSync('unzip', ['-o', zipPath, '-d', destDir]);
  }
}

async function downloadFromGcbaApi(destZip) {
  loadEnv();
  const id = process.env.GCBA_CLIENT_ID || '';
  const secret = process.env.GCBA_CLIENT_SECRET || '';
  if (!id || !secret) {
    throw new Error(
      'No pasaste un archivo ZIP y no hay GCBA_CLIENT_ID/GCBA_CLIENT_SECRET en .env.\n' +
      'Descargá el ZIP gratis de https://data.buenosaires.gob.ar/dataset/colectivos-gtfs y ejecutá:\n' +
      '  node scripts/import-gtfs.js C:\\ruta\\colectivos-gtfs.zip'
    );
  }
  const url = `https://apitransporte.buenosaires.gob.ar/colectivos/feed-gtfs?client_id=${encodeURIComponent(id)}&client_secret=${encodeURIComponent(secret)}`;
  console.log('Descargando GTFS oficial desde API Transporte GCBA...');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API GCBA respondió HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destZip, buf);
}

async function main() {
  let inputPath = process.argv[2];
  let workDir = null;
  let cleanupTemp = false;

  if (!inputPath) {
    workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bondiradar-gtfs-'));
    cleanupTemp = true;
    const zipFile = path.join(workDir, 'gtfs.zip');
    await downloadFromGcbaApi(zipFile);
    const extracted = path.join(workDir, 'extracted');
    extractZip(zipFile, extracted);
    workDir = extracted;
  } else {
    inputPath = path.resolve(inputPath);
    if (!fs.existsSync(inputPath)) {
      throw new Error(`No existe la ruta: ${inputPath}`);
    }
    if (fs.statSync(inputPath).isDirectory()) {
      workDir = inputPath;
    } else {
      workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bondiradar-gtfs-'));
      cleanupTemp = true;
      console.log('Descomprimiendo el ZIP del GTFS...');
      extractZip(inputPath, workDir);
    }
  }

  // Si el zip contenía una subcarpeta única, entrar en ella
  if (!fs.existsSync(path.join(workDir, 'routes.txt'))) {
    const subdirs = fs.readdirSync(workDir).map((n) => path.join(workDir, n)).filter((p) => fs.statSync(p).isDirectory());
    const found = subdirs.find((d) => fs.existsSync(path.join(d, 'routes.txt')));
    if (found) workDir = found;
  }

  console.log(`Leyendo archivos GTFS desde: ${workDir}`);

  // --- 1) routes.txt (chico) ---
  const routes = await readCsvAll(path.join(workDir, 'routes.txt'), 'routes.txt');
  if (routes.length === 0) throw new Error('El GTFS no contiene routes.txt válido.');
  console.log(`   routes.txt: ${routes.length} recorridos`);

  // --- 2) trips.txt en streaming: nos quedamos SOLO con un viaje representativo por sentido ---
  // (guardar los ~300.000 viajes completos en memoria es justamente lo que rompía el importador)
  const pick = new Map(); // route_id -> { d0shape, d0any, first, d1shape, d1any }
  let tripCount = 0;
  await streamCsv(path.join(workDir, 'trips.txt'), (t) => {
    tripCount++;
    const slim = {
      trip_id: t.trip_id,
      direction_id: t.direction_id,
      shape_id: t.shape_id,
      trip_headsign: t.trip_headsign
    };
    let p = pick.get(t.route_id);
    if (!p) {
      p = { d0shape: null, d0any: null, first: null, d1shape: null, d1any: null };
      pick.set(t.route_id, p);
    }
    if (!p.first) p.first = slim;
    if (t.direction_id === '0') {
      if (!p.d0any) p.d0any = slim;
      if (!p.d0shape && t.shape_id) p.d0shape = slim;
    } else if (t.direction_id === '1') {
      if (!p.d1any) p.d1any = slim;
      if (!p.d1shape && t.shape_id) p.d1shape = slim;
    }
  }, 'trips.txt');
  console.log(`   trips.txt: ${tripCount} viajes`);

  // --- 3) Elegir ida/vuelta por recorrido ---
  const selectedTripIds = new Set();
  const neededShapeIds = new Set();
  const routeChoices = [];
  for (const r of routes) {
    const shortName = (r.route_short_name || r.route_id || '').trim();
    if (!shortName) continue;
    const p = pick.get(r.route_id);
    if (!p) continue;
    const idaTrip = p.d0shape || p.d0any || p.first;
    const vueltaTrip = p.d1shape || p.d1any;
    if (!idaTrip && !vueltaTrip) continue;
    for (const t of [idaTrip, vueltaTrip]) {
      if (!t) continue;
      selectedTripIds.add(t.trip_id);
      if (t.shape_id) neededShapeIds.add(t.shape_id);
    }
    routeChoices.push({ route: r, shortName, idaTrip, vueltaTrip });
  }
  pick.clear();
  console.log(`   ${routeChoices.length} recorridos con ida/vuelta; ${selectedTripIds.size} viajes representativos`);

  // --- 4) stops.txt ---
  const stopMap = new Map();
  await streamCsv(path.join(workDir, 'stops.txt'), (s) => {
    const lat = Number(s.stop_lat);
    const lng = Number(s.stop_lon);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      stopMap.set(s.stop_id, { id: s.stop_id, name: s.stop_name || 'Parada', lat, lng });
    }
  }, 'stops.txt');
  console.log(`   stops.txt: ${stopMap.size} paradas`);

  // --- 5) shapes.txt en streaming, solo los shapes que usamos ---
  const shapesById = new Map();
  await streamCsv(path.join(workDir, 'shapes.txt'), (sh) => {
    if (!neededShapeIds.has(sh.shape_id)) return;
    const lat = Number(sh.shape_pt_lat);
    const lng = Number(sh.shape_pt_lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    const seq = Number(sh.shape_pt_sequence) || 0;
    if (!shapesById.has(sh.shape_id)) shapesById.set(sh.shape_id, []);
    shapesById.get(sh.shape_id).push({ seq, lat, lng });
  }, 'shapes.txt');
  for (const [id, pts] of shapesById) {
    pts.sort((a, b) => a.seq - b.seq);
    shapesById.set(id, simplifyPath(pts.map((p) => [Number(p.lat.toFixed(5)), Number(p.lng.toFixed(5))])));
  }
  console.log(`   shapes.txt: ${shapesById.size} trazados`);

  // --- 6) stop_times.txt en streaming (es el archivo de ~1,4 GB): solo los viajes elegidos ---
  const tripStops = new Map();
  await streamCsv(path.join(workDir, 'stop_times.txt'), (st) => {
    if (!selectedTripIds.has(st.trip_id)) return;
    if (!tripStops.has(st.trip_id)) tripStops.set(st.trip_id, []);
    tripStops.get(st.trip_id).push({ seq: Number(st.stop_sequence) || 0, stopId: st.stop_id });
  }, 'stop_times.txt');
  console.log(`   stop_times.txt: paradas cargadas para ${tripStops.size} viajes`);

  function buildDir(trip, fallbackLabel, color) {
    if (!trip) return null;
    const rawStops = (tripStops.get(trip.trip_id) || [])
      .sort((a, b) => a.seq - b.seq)
      .map((x) => stopMap.get(x.stopId))
      .filter(Boolean);

    let pathPts = (trip.shape_id && shapesById.get(trip.shape_id)) || [];
    if (pathPts.length < 2 && rawStops.length >= 2) {
      pathPts = simplifyPath(rawStops.map((s) => [s.lat, s.lng]));
    }
    if (pathPts.length < 2) return null;

    // Limitar paradas visibles a un máximo razonable si hay demasiadas
    const stopsOut = rawStops.length > 60 ? simplifyPath(rawStops, 60) : rawStops;
    const headsign = trip.trip_headsign || fallbackLabel;

    return {
      label: headsign.startsWith('Hacia') ? headsign : `Hacia ${headsign}`,
      destination: headsign,
      color,
      path: pathPts,
      stops: stopsOut
    };
  }

  const byNumber = new Map();
  for (const { route, shortName, idaTrip, vueltaTrip } of routeChoices) {
    const ida = buildDir(idaTrip, 'Cabecera Ida', '#16a34a');
    const vuelta = buildDir(vueltaTrip, 'Cabecera Vuelta', '#dc2626') ||
      (ida ? { ...ida, label: 'Vuelta', color: '#dc2626', path: [...ida.path].reverse(), stops: [...ida.stops].reverse() } : null);

    if (!ida || !vuelta) continue;

    // Si ya existe ese número, preferir el que tenga más paradas
    const existing = byNumber.get(shortName);
    if (!existing || ida.stops.length > existing.ida.stops.length) {
      // En el GTFS oficial route_short_name trae el ramal pegado al número ("152A"),
      // route_desc trae el texto legible ("La Boca - Olivos") y route_long_name un código
      // interno ("JNAMBA152") que no sirve para mostrarle a nadie.
      const sufijo = (shortName.match(/[A-Za-z]+$/) || [''])[0];
      const descripcion = (route.route_desc || '').trim();
      byNumber.set(shortName, {
        id: shortName,
        number: shortName,
        name: descripcion || `${vuelta.destination} ↔ ${ida.destination}`,
        corridor: descripcion || `${vuelta.destination} ↔ ${ida.destination}`,
        jurisdiction: 'CABA / AMBA (GTFS Oficial)',
        ramal: sufijo ? `Ramal ${sufijo.toUpperCase()}` : 'Ramal único',
        ida,
        vuelta
      });
    }
  }

  const result = Array.from(byNumber.values()).sort((a, b) =>
    a.number.localeCompare(b.number, 'es', { numeric: true })
  );

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(result), 'utf8');
  const mb = (fs.statSync(OUTPUT_PATH).size / 1024 / 1024).toFixed(1);
  console.log(`✅ Importadas ${result.length} líneas oficiales en ${OUTPUT_PATH} (${mb} MB)`);

  // La app Android lee el mismo archivo desde sus assets: lo copiamos para que
  // la web y el APK nunca queden con datos distintos.
  fs.mkdirSync(path.dirname(ANDROID_ASSET_PATH), { recursive: true });
  fs.copyFileSync(OUTPUT_PATH, ANDROID_ASSET_PATH);
  console.log(`   copiado también a ${ANDROID_ASSET_PATH} (assets del APK)`);

  if (cleanupTemp && workDir) {
    fs.rmSync(path.dirname(workDir), { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('❌ Error importando GTFS:', err.message);
  process.exit(1);
});
