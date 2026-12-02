import { TransitMap } from './map.js';
import {
  computeIncomingBuses,
  formatCuadras,
  recommendDirection
} from './geo.js';

const STORAGE_FAVS_KEY = 'bondiradar_favorites_v1';

// Estado global de la app
const state = {
  allLines: [],
  favorites: loadFavorites(),
  selectedLine: null,
  userPos: { lat: -34.5956, lng: -58.3935 }, // Default: Av. Santa Fe y Callao (CABA)
  destPos: null,
  activeDir: null, // 'ida' | 'vuelta' | null
  hideOtherRoute: false,
  showBuses: false,
  vehicles: [],
  vehicleSource: 'demo',
  busPollTimer: null,
  recommendation: null
};

// Elementos del DOM
const el = {
  modeBadge: document.getElementById('mode-badge'),
  btnLocate: document.getElementById('btn-locate'),
  btnApiConfig: document.getElementById('btn-api-config'),
  lineSearch: document.getElementById('line-search'),
  btnClearLine: document.getElementById('btn-clear-line'),
  lineResults: document.getElementById('line-results'),
  destSearch: document.getElementById('dest-search'),
  btnClearDest: document.getElementById('btn-clear-dest'),
  destResults: document.getElementById('dest-results'),
  favoritesList: document.getElementById('favorites-list'),
  tripCard: document.getElementById('trip-card'),
  btnSheetToggle: document.getElementById('btn-sheet-toggle'),
  cardLineBadge: document.getElementById('card-line-badge'),
  cardLineName: document.getElementById('card-line-name'),
  cardLineRamal: document.getElementById('card-line-ramal'),
  btnFavToggle: document.getElementById('btn-fav-toggle'),
  pillIda: document.getElementById('pill-ida'),
  pillVuelta: document.getElementById('pill-vuelta'),
  idaDestLabel: document.getElementById('ida-dest-label'),
  vueltaDestLabel: document.getElementById('vuelta-dest-label'),
  stopStatusBox: document.getElementById('stop-status-box'),
  stopStatusBadge: document.getElementById('stop-status-badge'),
  stopStatusDetail: document.getElementById('stop-status-detail'),
  btnToggleBuses: document.getElementById('btn-toggle-buses'),
  btnToggleOtherRoute: document.getElementById('btn-toggle-other-route'),
  incomingBuses: document.getElementById('incoming-buses'),
  btnSnapStop: document.getElementById('btn-snap-stop'),
  apiDialog: document.getElementById('api-dialog'),
  apiForm: document.getElementById('api-form'),
  btnCloseDialog: document.getElementById('btn-close-dialog'),
  inputClientId: document.getElementById('input-client-id'),
  inputClientSecret: document.getElementById('input-client-secret'),
  apiFeedback: document.getElementById('api-feedback')
};

function loadFavorites() {
  try {
    const raw = localStorage.getItem(STORAGE_FAVS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return ['152', '60', '39'];
}

function saveFavorites() {
  try {
    localStorage.setItem(STORAGE_FAVS_KEY, JSON.stringify(state.favorites));
  } catch {
    // ignore
  }
}

const map = new TransitMap('map', {
  onUserMove: (pos) => {
    state.userPos = pos;
    map.setUserLocation(pos);
    recomputeTrip();
  }
});

// Inicializar mapa en ubicación por defecto y pedir GPS real del navegador
map.setUserLocation(state.userPos);

function requestRealGeolocation({ pan = true } = {}) {
  if (!('geolocation' in navigator)) return;
  navigator.geolocation.getCurrentPosition(
    (position) => {
      state.userPos = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
      map.setUserLocation(state.userPos, { pan });
      recomputeTrip();
    },
    () => {
      // Si el usuario deniega GPS, mantenemos el punto en CABA y se puede mover tocando el mapa
      if (pan) map.setUserLocation(state.userPos, { pan: true });
    },
    { enableHighAccuracy: true, timeout: 6000 }
  );
}

// Cargar estado del servidor y lista de líneas
async function init() {
  try {
    const [statusRes, linesRes] = await Promise.all([
      fetch('/api/status').then((r) => r.json()),
      fetch('/api/lines').then((r) => r.json())
    ]);

    updateModeBadge(statusRes.mode === 'gcba-live');
    state.allLines = linesRes.lines || [];
    renderFavorites();
  } catch (err) {
    console.error('Error inicializando BondiRadar:', err);
  }

  requestRealGeolocation({ pan: false });
}

function updateModeBadge(isLive) {
  if (isLive) {
    el.modeBadge.textContent = 'GCBA En Vivo';
    el.modeBadge.className = 'mode-badge mode-live';
  } else {
    el.modeBadge.textContent = 'Modo Demo';
    el.modeBadge.className = 'mode-badge mode-demo';
  }
}

// Renderizar barra de favoritos
function renderFavorites() {
  el.favoritesList.innerHTML = '';
  for (const lineNum of state.favorites) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `fav-chip ${state.selectedLine?.number === lineNum ? 'active' : ''}`;
    btn.textContent = `★ ${lineNum}`;
    btn.addEventListener('click', () => selectLine(lineNum));
    el.favoritesList.appendChild(btn);
  }
}

// Seleccionar línea y cargar recorrido oficial (ida verde / vuelta roja)
async function selectLine(lineId) {
  try {
    const res = await fetch(`/api/lines/${encodeURIComponent(lineId)}`);
    if (!res.ok) return;
    const data = await res.json();
    state.selectedLine = data.line;
    state.hideOtherRoute = false;
    state.activeDir = null;
    state.vehicles = [];

    el.lineSearch.value = `Línea ${state.selectedLine.number} — ${state.selectedLine.name}`;
    el.btnClearLine.classList.remove('hidden');
    el.lineResults.classList.add('hidden');

    renderFavorites();
    recomputeTrip({ fitBounds: true });

    if (state.showBuses) {
      fetchAndRenderBuses();
    }
  } catch (err) {
    console.error('Error cargando línea:', err);
  }
}

// Recalcular sentido recomendado, distancia a parada y estado de la UI
function recomputeTrip({ fitBounds = false } = {}) {
  const line = state.selectedLine;
  if (!line) {
    el.tripCard.classList.add('hidden');
    return;
  }

  el.tripCard.classList.remove('hidden');
  el.cardLineBadge.textContent = line.number;
  el.cardLineName.textContent = line.name;
  el.cardLineRamal.textContent = `${line.ramal} · ${line.jurisdiction}`;
  el.idaDestLabel.textContent = line.ida.label.replace(/^Hacia\s+/i, '');
  el.vueltaDestLabel.textContent = line.vuelta.label.replace(/^Hacia\s+/i, '');

  const isFav = state.favorites.includes(line.number);
  el.btnFavToggle.textContent = isFav ? '★' : '☆';
  el.btnFavToggle.classList.toggle('is-fav', isFav);

  // Calcular recomendación automática si hay destino
  const rec = recommendDirection(line, state.userPos, state.destPos);
  state.recommendation = rec;

  if (state.destPos && rec?.recommendedDir) {
    state.activeDir = rec.recommendedDir;
  }

  // Actualizar pills de Ida (verde) / Vuelta (roja)
  el.pillIda.classList.toggle('selected-ida', state.activeDir === 'ida');
  el.pillVuelta.classList.toggle('selected-vuelta', state.activeDir === 'vuelta');
  el.pillIda.classList.toggle('dimmed', state.activeDir === 'vuelta' && state.hideOtherRoute);
  el.pillVuelta.classList.toggle('dimmed', state.activeDir === 'ida' && state.hideOtherRoute);

  // Determinar parada más cercana para el sentido elegido (o el más cercano general)
  let nearestInfo = null;
  if (state.activeDir) {
    nearestInfo = rec[state.activeDir];
  } else if (rec) {
    nearestInfo = rec.ida.distanceMeters <= rec.vuelta.distanceMeters ? rec.ida : rec.vuelta;
  }

  // Mensaje de estado de la parada ("Ya estás en la parada" o "Estás a X cuadras")
  if (state.activeDir && nearestInfo) {
    const dirObj = line[state.activeDir];
    const colorName = state.activeDir === 'ida' ? 'verde (Ida)' : 'roja (Vuelta)';

    if (nearestInfo.atStop) {
      el.stopStatusBox.classList.add('at-stop');
      el.stopStatusBadge.textContent = '✅ Ya estás en la parada';
      el.stopStatusDetail.textContent = `${nearestInfo.stop.name} · Tomá la ruta ${colorName} (${dirObj.label}).`;
      el.btnSnapStop.classList.add('hidden');
    } else {
      el.stopStatusBox.classList.remove('at-stop');
      const distText = formatCuadras(nearestInfo.distanceMeters);
      const prefix = state.destPos ? `Te conviene la ruta ${colorName}. ` : `Ruta ${colorName}. `;
      el.stopStatusBadge.textContent = `🚶 Estás ${distText} de tu parada`;
      el.stopStatusDetail.textContent = `${prefix}Parada: ${nearestInfo.stop.name}`;
      el.btnSnapStop.classList.remove('hidden');
    }

    // Mostrar botón para ocultar/mostrar la ruta que no te corresponde
    el.btnToggleOtherRoute.classList.remove('hidden');
    const otherColor = state.activeDir === 'ida' ? 'Vuelta (roja)' : 'Ida (verde)';
    el.btnToggleOtherRoute.textContent = state.hideOtherRoute
      ? `👁️ Volver a mostrar ${otherColor}`
      : `✂️ Quitar ruta ${otherColor} del mapa`;
  } else {
    el.stopStatusBox.classList.remove('at-stop');
    el.stopStatusBadge.textContent = 'Verde = Ida · Roja = Vuelta (seguí las flechas)';
    el.stopStatusDetail.textContent =
      'Escribí tu destino arriba o tocá Ida / Vuelta para saber a cuántas cuadras está tu parada.';
    el.btnToggleOtherRoute.classList.add('hidden');
    el.btnSnapStop.classList.add('hidden');
  }

  // Botón "Mostrar colectivos en la ruta"
  el.btnToggleBuses.classList.toggle('active', state.showBuses);
  el.btnToggleBuses.textContent = state.showBuses
    ? '🟢 Ocultar colectivos en la ruta'
    : '🚌 Mostrar colectivos en la ruta';

  // Renderizar mapa
  map.renderLine(line, {
    activeDir: state.activeDir,
    hideOtherRoute: state.hideOtherRoute,
    nearestStopId: state.activeDir && nearestInfo ? nearestInfo.stop?.id : null,
    fitBounds
  });

  map.renderBuses(state.vehicles, {
    visible: state.showBuses,
    activeDir: state.activeDir,
    hideOtherRoute: state.hideOtherRoute
  });

  renderIncomingBusesList(nearestInfo?.stop || null);
}

function renderIncomingBusesList(boardStop) {
  if (!state.showBuses || !state.selectedLine || state.vehicles.length === 0) {
    el.incomingBuses.classList.add('hidden');
    return;
  }

  el.incomingBuses.classList.remove('hidden');
  el.incomingBuses.innerHTML = '';

  if (state.activeDir && boardStop) {
    const incoming = computeIncomingBuses(state.vehicles, state.selectedLine, state.activeDir, boardStop);
    if (incoming.length === 0) {
      el.incomingBuses.innerHTML =
        '<div class="bus-row"><span>No hay colectivos acercándose a esta parada todavía.</span></div>';
      return;
    }

    for (const bus of incoming.slice(0, 3)) {
      const row = document.createElement('div');
      row.className = 'bus-row';
      const dotClass = bus.direction === 'ida' ? 'dot-ida' : 'dot-vuelta';
      const distLabel = bus.cuadrasAway <= 1 ? 'Llegando' : `a ${bus.cuadrasAway} cuadras`;
      row.innerHTML = `
        <div class="bus-row-left">
          <span class="dir-dot ${dotClass}"></span>
          <span>Interno ${bus.interno} · ${distLabel}</span>
        </div>
        <div>
          <span class="bus-eta">~${bus.etaMin} min</span>
          <span class="bus-freshness"> · GPS ${bus.ageSec}s</span>
        </div>
      `;
      el.incomingBuses.appendChild(row);
    }
  } else {
    const idaCount = state.vehicles.filter((v) => v.direction === 'ida').length;
    const vueltaCount = state.vehicles.filter((v) => v.direction === 'vuelta').length;
    el.incomingBuses.innerHTML = `
      <div class="bus-row">
        <span>Mostrando <strong>${idaCount}</strong> en Ida (verde) y <strong>${vueltaCount}</strong> en Vuelta (roja)</span>
        <span class="bus-freshness">${state.vehicleSource === 'gcba-live' ? 'En vivo' : 'Demo'}</span>
      </div>
    `;
  }
}

// Polling en vivo de colectivos
async function fetchAndRenderBuses() {
  if (!state.selectedLine || !state.showBuses) return;
  try {
    const res = await fetch(`/api/lines/${encodeURIComponent(state.selectedLine.id)}/vehicles`);
    if (!res.ok) return;
    const data = await res.json();
    state.vehicles = data.vehicles || [];
    state.vehicleSource = data.source || 'demo';
    updateModeBadge(state.vehicleSource === 'gcba-live');

    map.renderBuses(state.vehicles, {
      visible: state.showBuses,
      activeDir: state.activeDir,
      hideOtherRoute: state.hideOtherRoute
    });

    const boardStop =
      state.activeDir && state.recommendation ? state.recommendation[state.activeDir]?.stop : null;
    renderIncomingBusesList(boardStop);
  } catch (err) {
    console.error('Error actualizando colectivos:', err);
  }
}

function startBusPolling() {
  stopBusPolling();
  fetchAndRenderBuses();
  state.busPollTimer = setInterval(fetchAndRenderBuses, 5000);
}

function stopBusPolling() {
  if (state.busPollTimer) {
    clearInterval(state.busPollTimer);
    state.busPollTimer = null;
  }
}

// --- Eventos de Buscador de Líneas ---
function renderLineDropdown(query) {
  const q = query.trim().toLowerCase();
  const matches = state.allLines.filter(
    (l) =>
      !q ||
      l.number.toLowerCase().includes(q) ||
      l.name.toLowerCase().includes(q) ||
      l.corridor.toLowerCase().includes(q)
  );

  el.lineResults.innerHTML = '';
  if (matches.length === 0) {
    el.lineResults.innerHTML = '<div class="dropdown-item"><span class="dropdown-sub">No encontramos esa línea todavía</span></div>';
  } else {
    for (const l of matches) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dropdown-item';
      btn.innerHTML = `
        <span class="dropdown-badge">${l.number}</span>
        <span class="dropdown-meta">
          <span class="dropdown-title">${l.name}</span>
          <span class="dropdown-sub">${l.corridor}</span>
        </span>
      `;
      btn.addEventListener('click', () => selectLine(l.id));
      el.lineResults.appendChild(btn);
    }
  }
  el.lineResults.classList.remove('hidden');
}

el.lineSearch.addEventListener('focus', () => {
  if (state.selectedLine && el.lineSearch.value.startsWith('Línea ')) {
    el.lineSearch.select();
  }
  renderLineDropdown(el.lineSearch.value.startsWith('Línea ') ? '' : el.lineSearch.value);
});

el.lineSearch.addEventListener('input', (e) => {
  const val = e.target.value;
  el.btnClearLine.classList.toggle('hidden', !val);
  renderLineDropdown(val);
});

el.btnClearLine.addEventListener('click', () => {
  el.lineSearch.value = '';
  el.btnClearLine.classList.add('hidden');
  state.selectedLine = null;
  state.activeDir = null;
  state.hideOtherRoute = false;
  state.showBuses = false;
  stopBusPolling();
  map.renderLine(null);
  map.clearBuses();
  el.tripCard.classList.add('hidden');
  renderFavorites();
});

// --- Eventos de Buscador de Destino ---
let destDebounce = null;
el.destSearch.addEventListener('input', (e) => {
  const q = e.target.value.trim();
  el.btnClearDest.classList.toggle('hidden', !q);
  clearTimeout(destDebounce);
  if (q.length < 2) {
    el.destResults.classList.add('hidden');
    return;
  }
  destDebounce = setTimeout(async () => {
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      renderDestDropdown(data.results || []);
    } catch {
      el.destResults.classList.add('hidden');
    }
  }, 260);
});

function renderDestDropdown(results) {
  el.destResults.innerHTML = '';
  if (results.length === 0) {
    el.destResults.innerHTML =
      '<div class="dropdown-item"><span class="dropdown-sub">Probá con una intersección o barrio (ej. Plaza Italia, Cabildo y Juramento)</span></div>';
  } else {
    for (const r of results) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'dropdown-item';
      btn.innerHTML = `
        <span aria-hidden="true">📍</span>
        <span class="dropdown-meta">
          <span class="dropdown-title">${r.name}</span>
          <span class="dropdown-sub">${r.source === 'usig' ? 'Dirección oficial GCBA' : 'CABA / AMBA'}</span>
        </span>
      `;
      btn.addEventListener('click', () => {
        state.destPos = { lat: r.lat, lng: r.lng, name: r.name };
        el.destSearch.value = r.name;
        el.btnClearDest.classList.remove('hidden');
        el.destResults.classList.add('hidden');
        map.setDestination(state.destPos);
        recomputeTrip();
      });
      el.destResults.appendChild(btn);
    }
  }
  el.destResults.classList.remove('hidden');
}

el.btnClearDest.addEventListener('click', () => {
  el.destSearch.value = '';
  el.btnClearDest.classList.add('hidden');
  el.destResults.classList.add('hidden');
  state.destPos = null;
  map.setDestination(null);
  recomputeTrip();
});

// Cerrar dropdowns al tocar afuera
document.addEventListener('click', (e) => {
  if (!e.target.closest('.input-wrap')) {
    el.lineResults.classList.add('hidden');
    el.destResults.classList.add('hidden');
  }
});

// --- Eventos de la Tarjeta de Recorrido ---
el.btnFavToggle.addEventListener('click', () => {
  if (!state.selectedLine) return;
  const num = state.selectedLine.number;
  if (state.favorites.includes(num)) {
    state.favorites = state.favorites.filter((f) => f !== num);
  } else {
    state.favorites = [num, ...state.favorites];
  }
  saveFavorites();
  renderFavorites();
  recomputeTrip();
});

el.pillIda.addEventListener('click', () => {
  state.activeDir = 'ida';
  recomputeTrip();
});

el.pillVuelta.addEventListener('click', () => {
  state.activeDir = 'vuelta';
  recomputeTrip();
});

el.btnToggleBuses.addEventListener('click', () => {
  state.showBuses = !state.showBuses;
  if (state.showBuses) {
    startBusPolling();
  } else {
    stopBusPolling();
    map.clearBuses();
  }
  recomputeTrip();
});

el.btnToggleOtherRoute.addEventListener('click', () => {
  state.hideOtherRoute = !state.hideOtherRoute;
  recomputeTrip();
});

// Botón de prueba rápida: te para exactamente en la parada más cercana para ver "Ya estás en la parada"
el.btnSnapStop.addEventListener('click', () => {
  if (!state.activeDir || !state.recommendation) return;
  const stop = state.recommendation[state.activeDir]?.stop;
  if (!stop) return;
  state.userPos = { lat: stop.lat, lng: stop.lng };
  map.setUserLocation(state.userPos, { pan: true });
  recomputeTrip();
});

el.btnLocate.addEventListener('click', () => {
  requestRealGeolocation({ pan: true });
});

// --- Modal API GCBA ---
el.btnApiConfig.addEventListener('click', () => {
  el.apiFeedback.classList.add('hidden');
  el.apiDialog.showModal();
});

el.btnCloseDialog.addEventListener('click', () => {
  el.apiDialog.close();
});

el.apiForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const clientId = el.inputClientId.value.trim();
  const clientSecret = el.inputClientSecret.value.trim();

  el.apiFeedback.classList.remove('hidden', 'ok', 'err');
  el.apiFeedback.textContent = 'Probando conexión con API Transporte GCBA...';

  try {
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId, clientSecret })
    });
    const data = await res.json();
    if (data.liveOk) {
      el.apiFeedback.classList.add('ok');
      el.apiFeedback.textContent = '✅ ¡Conectado! BondiRadar ya está usando GPS en vivo del GCBA.';
      updateModeBadge(true);
      if (state.showBuses) fetchAndRenderBuses();
    } else if (data.hasCredentials) {
      el.apiFeedback.classList.add('err');
      el.apiFeedback.textContent = `Credenciales guardadas, pero la API GCBA respondió con error (${data.lastError || 'sin respuesta'}). Seguimos en Modo Demo como respaldo.`;
      updateModeBadge(false);
    } else {
      el.apiFeedback.classList.add('ok');
      el.apiFeedback.textContent = 'Credenciales limpiadas. Modo Demo activo.';
      updateModeBadge(false);
    }
  } catch (err) {
    el.apiFeedback.classList.add('err');
    el.apiFeedback.textContent = `Error al guardar: ${err.message}`;
  }
});

// Colapsar/expandir bottom sheet en Android con un toque
if (el.btnSheetToggle) {
  el.btnSheetToggle.addEventListener('click', () => {
    el.tripCard.classList.toggle('collapsed');
  });
}

// Registrar Service Worker para instalación PWA en Android Chrome
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}

init();
