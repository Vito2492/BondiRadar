import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BUS_LINES as DEFAULT_BUS_LINES, LOCAL_PLACES } from './data/lines.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, 'public');
const ENV_PATH = path.join(__dirname, '.env');
const GTFS_LINES_PATH = path.join(__dirname, 'data', 'gtfs-lines.json');

// Cargar líneas oficiales importadas de GTFS si existen; sino usar catálogo base
function loadBusLines() {
  if (fs.existsSync(GTFS_LINES_PATH)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(GTFS_LINES_PATH, 'utf8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        console.log(`GTFS oficial cargado: ${parsed.length} líneas disponibles`);
        return parsed;
      }
    } catch (err) {
      console.warn('No se pudo leer data/gtfs-lines.json, usando catálogo base:', err.message);
    }
  }
  return DEFAULT_BUS_LINES;
}

const BUS_LINES = loadBusLines();

// Cargar .env si existe
function loadEnvFile() {
  if (!fs.existsSync(ENV_PATH)) return;
  const content = fs.readFileSync(ENV_PATH, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile();

let gcbaCredentials = {
  clientId: process.env.GCBA_CLIENT_ID || '',
  clientSecret: process.env.GCBA_CLIENT_SECRET || ''
};

const PORT = Number(process.env.PORT || 3030);

// Caché en memoria para no saturar la API del GCBA (TTL: 12 segundos)
const gcbaCache = {
  timestamp: 0,
  data: null,
  lastError: null
};
const CACHE_TTL_MS = 12_000;

// Helpers geográficos para interpolar colectivos simulados sobre las rutas oficiales
function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function interpolateAlongPath(coords, fraction) {
  if (!coords || coords.length === 0) return { lat: -34.6037, lng: -58.3816, bearing: 0 };
  if (coords.length === 1) return { lat: coords[0][0], lng: coords[0][1], bearing: 0 };

  const segLengths = [];
  let totalLength = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const len = haversineMeters(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1]);
    segLengths.push(len);
    totalLength += len;
  }

  const targetDist = Math.max(0, Math.min(1, fraction)) * totalLength;
  let accum = 0;
  for (let i = 0; i < segLengths.length; i++) {
    if (accum + segLengths[i] >= targetDist || i === segLengths.length - 1) {
      const localFrac = segLengths[i] > 0 ? (targetDist - accum) / segLengths[i] : 0;
      const [lat1, lng1] = coords[i];
      const [lat2, lng2] = coords[i + 1];
      const lat = lat1 + (lat2 - lat1) * localFrac;
      const lng = lng1 + (lng2 - lng1) * localFrac;
      const bearing = (Math.atan2(lng2 - lng1, lat2 - lat1) * 180) / Math.PI;
      return { lat, lng, bearing: (bearing + 360) % 360 };
    }
    accum += segLengths[i];
  }
  return { lat: coords[0][0], lng: coords[0][1], bearing: 0 };
}

// Genera posiciones en vivo realistas sobre la traza de la línea para modo demo / fallback
function buildSimulatedVehicles(line) {
  const nowSec = Math.floor(Date.now() / 1000);
  const vehicles = [];
  const lineSeed = Number.parseInt(line.number, 10) || 100;

  for (const dirKey of ['ida', 'vuelta']) {
    const route = line[dirKey];
    const count = 4;
    for (let i = 0; i < count; i++) {
      // Ciclo de ~18 minutos para recorrer toda la traza
      const cycleSeconds = 1080;
      const offset = ((lineSeed * 37 + i * 270 + (dirKey === 'vuelta' ? 135 : 0)) % cycleSeconds);
      const frac = ((nowSec + offset) % cycleSeconds) / cycleSeconds;
      const pos = interpolateAlongPath(route.path, frac);
      const speedKmh = 18 + ((lineSeed + i * 7 + Math.floor(nowSec / 15)) % 14);
      const reportAgeSec = 3 + ((nowSec + i * 5) % 14);

      vehicles.push({
        id: `${line.number}-${dirKey === 'ida' ? 'I' : 'V'}-${101 + i}`,
        interno: `${100 + ((lineSeed + i * 13) % 89)}`,
        line: line.number,
        direction: dirKey,
        directionLabel: route.label,
        lat: Number(pos.lat.toFixed(6)),
        lng: Number(pos.lng.toFixed(6)),
        bearing: Math.round(pos.bearing),
        speedKmh,
        timestamp: nowSec - reportAgeSec,
        ageSec: reportAgeSec,
        source: 'demo'
      });
    }
  }
  return vehicles;
}

// Consulta real a la API Transporte GCBA (vehiclePositionsSimple)
async function fetchGcbaVehicles(lineNumber) {
  if (!gcbaCredentials.clientId || !gcbaCredentials.clientSecret) {
    return null;
  }

  const now = Date.now();
  if (gcbaCache.data && now - gcbaCache.timestamp < CACHE_TTL_MS) {
    return filterGcbaByLine(gcbaCache.data, lineNumber);
  }

  const url = new URL('https://apitransporte.buenosaires.gob.ar/colectivos/vehiclePositionsSimple');
  url.searchParams.set('client_id', gcbaCredentials.clientId);
  url.searchParams.set('client_secret', gcbaCredentials.clientSecret);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    clearTimeout(timeout);

    if (!res.ok) {
      throw new Error(`GCBA API HTTP ${res.status}`);
    }
    const json = await res.json();
    const list = Array.isArray(json) ? json : [];
    gcbaCache.timestamp = now;
    gcbaCache.data = list;
    gcbaCache.lastError = null;
    return filterGcbaByLine(list, lineNumber);
  } catch (err) {
    clearTimeout(timeout);
    gcbaCache.lastError = err.message;
    return null;
  }
}

function filterGcbaByLine(rawList, lineNumber) {
  const nowSec = Math.floor(Date.now() / 1000);
  const target = String(lineNumber).trim().toUpperCase();
  const matched = rawList.filter((item) => {
    const routeName = String(item.route_short_name || '').trim().toUpperCase();
    return routeName === target || routeName.startsWith(`${target} `) || routeName.replace(/[A-Z]+$/, '') === target;
  });

  return matched
    .map((item) => {
      const ts = Number(item.timestamp) || nowSec;
      const ageSec = Math.max(0, nowSec - ts);
      const dirKey = Number(item.direction) === 1 ? 'vuelta' : 'ida';
      return {
        id: String(item.id || `${target}-${Math.random().toString(36).slice(2, 7)}`),
        interno: String(item.id || 'N/D').slice(-4),
        line: target,
        direction: dirKey,
        directionLabel: item.trip_headsign || (dirKey === 'ida' ? 'Ida' : 'Vuelta'),
        lat: Number(item.latitude),
        lng: Number(item.longitude),
        bearing: 0,
        speedKmh: Math.round((Number(item.speed) || 0) * 3.6),
        timestamp: ts,
        ageSec,
        source: 'gcba-live'
      };
    })
    .filter((v) => Number.isFinite(v.lat) && Number.isFinite(v.lng) && v.ageSec < 600);
}

// Normalización / Geocoding de direcciones en CABA y AMBA (USIG GCBA + Nominatim + fallback local)
async function geocodeAddress(query) {
  const q = String(query || '').trim();
  if (!q) return [];

  const qLower = q.toLowerCase();
  const localMatches = LOCAL_PLACES.filter((p) => p.name.toLowerCase().includes(qLower))
    .slice(0, 5)
    .map((p) => ({ name: p.name, lat: p.lat, lng: p.lng, source: 'local' }));

  // 1) Intentar Normalizador oficial USIG del GCBA (cubre CABA y gran parte del AMBA)
  try {
    const usigUrl = `https://servicios.usig.buenosaires.gob.ar/normalizar/?direccion=${encodeURIComponent(q)}&geocodificar=true&maxOptions=6`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(usigUrl, { signal: controller.signal });
    clearTimeout(timer);

    if (res.ok) {
      const data = await res.json();
      const usigResults = (data.direccionesNormalizadas || [])
        .filter((d) => d.coordenadas && d.coordenadas.x && d.coordenadas.y)
        .map((d) => ({
          name: d.direccion,
          lat: Number(d.coordenadas.y),
          lng: Number(d.coordenadas.x),
          source: 'usig'
        }));

      if (usigResults.length > 0) {
        return [...localMatches.slice(0, 2), ...usigResults].slice(0, 6);
      }
    }
  } catch {
    // Silencioso: cae al siguiente proveedor
  }

  // 2) Fallback: OpenStreetMap Nominatim acotado al AMBA
  try {
    const nomUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=ar&viewbox=-58.75,-34.35,-58.15,-34.85&bounded=1&q=${encodeURIComponent(q + ', Buenos Aires')}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(nomUrl, {
      signal: controller.signal,
      headers: { 'User-Agent': 'BondiRadar-CABA/1.0' }
    });
    clearTimeout(timer);

    if (res.ok) {
      const items = await res.json();
      const nomResults = (Array.isArray(items) ? items : []).map((item) => ({
        name: item.display_name.split(',').slice(0, 3).join(','),
        lat: Number(item.lat),
        lng: Number(item.lon),
        source: 'osm'
      }));
      if (nomResults.length > 0) {
        return [...localMatches.slice(0, 2), ...nomResults].slice(0, 6);
      }
    }
  } catch {
    // Silencioso: devuelve coincidencias locales
  }

  return localMatches;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 100_000) {
        req.destroy();
        reject(new Error('Body demasiado grande'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('JSON inválido'));
      }
    });
    req.on('error', reject);
  });
}

function saveEnvCredentials(clientId, clientSecret) {
  const lines = [
    '# Credenciales de la API de Transporte del GCBA',
    `GCBA_CLIENT_ID=${clientId}`,
    `GCBA_CLIENT_SECRET=${clientSecret}`,
    `PORT=${PORT}`
  ];
  fs.writeFileSync(ENV_PATH, lines.join('\n') + '\n', 'utf8');
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;

  // --- API Endpoints ---
  if (pathname === '/api/status' && req.method === 'GET') {
    const hasCredentials = Boolean(gcbaCredentials.clientId && gcbaCredentials.clientSecret);
    return sendJson(res, 200, {
      ok: true,
      mode: hasCredentials && !gcbaCache.lastError ? 'gcba-live' : 'demo',
      hasCredentials,
      lastError: gcbaCache.lastError,
      linesCount: BUS_LINES.length
    });
  }

  if (pathname === '/api/config' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      const clientId = String(body.clientId || '').trim();
      const clientSecret = String(body.clientSecret || '').trim();
      gcbaCredentials = { clientId, clientSecret };
      gcbaCache.timestamp = 0;
      gcbaCache.data = null;
      gcbaCache.lastError = null;
      saveEnvCredentials(clientId, clientSecret);

      // Probar conexión si cargaron credenciales
      let liveOk = false;
      if (clientId && clientSecret) {
        const test = await fetchGcbaVehicles('152');
        liveOk = test !== null;
      }
      return sendJson(res, 200, {
        ok: true,
        hasCredentials: Boolean(clientId && clientSecret),
        liveOk,
        lastError: gcbaCache.lastError
      });
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  if (pathname === '/api/lines' && req.method === 'GET') {
    const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
    const list = BUS_LINES.filter((l) => {
      if (!q) return true;
      return (
        l.number.toLowerCase().includes(q) ||
        l.name.toLowerCase().includes(q) ||
        l.corridor.toLowerCase().includes(q)
      );
    }).map((l) => ({
      id: l.id,
      number: l.number,
      name: l.name,
      corridor: l.corridor,
      jurisdiction: l.jurisdiction,
      ramal: l.ramal,
      idaLabel: l.ida.label,
      vueltaLabel: l.vuelta.label
    }));
    return sendJson(res, 200, { lines: list });
  }

  if (pathname.startsWith('/api/lines/') && pathname.endsWith('/vehicles') && req.method === 'GET') {
    const parts = pathname.split('/');
    const lineId = decodeURIComponent(parts[3] || '');
    const line = BUS_LINES.find((l) => l.id === lineId || l.number === lineId);
    if (!line) {
      return sendJson(res, 404, { error: 'Línea no encontrada' });
    }

    const liveVehicles = await fetchGcbaVehicles(line.number);
    if (liveVehicles && liveVehicles.length > 0) {
      return sendJson(res, 200, {
        line: line.number,
        source: 'gcba-live',
        updatedAt: Date.now(),
        vehicles: liveVehicles
      });
    }

    return sendJson(res, 200, {
      line: line.number,
      source: 'demo',
      fallbackReason: gcbaCredentials.clientId ? gcbaCache.lastError || 'Sin unidades activas en feed GCBA' : 'Sin credenciales GCBA',
      updatedAt: Date.now(),
      vehicles: buildSimulatedVehicles(line)
    });
  }

  if (pathname.startsWith('/api/lines/') && req.method === 'GET') {
    const lineId = decodeURIComponent(pathname.replace('/api/lines/', ''));
    const line = BUS_LINES.find((l) => l.id === lineId || l.number === lineId);
    if (!line) {
      return sendJson(res, 404, { error: 'Línea no encontrada' });
    }
    return sendJson(res, 200, { line });
  }

  if (pathname === '/api/geocode' && req.method === 'GET') {
    const q = urlObj.searchParams.get('q') || '';
    const results = await geocodeAddress(q);
    return sendJson(res, 200, { results });
  }

  // --- Static Frontend Files ---
  let filePath = pathname === '/' ? '/index.html' : pathname;
  filePath = path.normalize(filePath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(PUBLIC_DIR, filePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('No encontrado');
    }
    const ext = path.extname(fullPath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

server.listen(PORT, () => {
  console.log(`BondiRadar corriendo en http://localhost:${PORT}`);
});
