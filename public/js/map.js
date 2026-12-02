import { calculateBearing, haversineMeters } from './geo.js';

// Controlador del mapa Leaflet: rutas Ida (verde) / Vuelta (roja) con flechas direccionales + colectivos en vivo

export class TransitMap {
  constructor(containerId, { onUserMove }) {
    this.map = L.map(containerId, {
      zoomControl: false,
      attributionControl: true
    }).setView([-34.5956, -58.3935], 13);

    L.control.zoom({ position: 'topright' }).addTo(this.map);

    // Mapa base limpio estilo CartoDB Voyager (rápido, gratis, muy legible para rutas verde/rojo)
    L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      subdomains: 'abcd',
      maxZoom: 19
    }).addTo(this.map);

    this.layers = {
      ida: L.layerGroup().addTo(this.map),
      vuelta: L.layerGroup().addTo(this.map),
      stops: L.layerGroup().addTo(this.map),
      buses: L.layerGroup().addTo(this.map),
      markers: L.layerGroup().addTo(this.map)
    };

    this.userMarker = null;
    this.destMarker = null;

    this.map.on('click', (e) => {
      if (onUserMove) {
        onUserMove({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    });
  }

  setUserLocation(pos, { pan = false } = {}) {
    if (!pos) return;
    if (!this.userMarker) {
      const icon = L.divIcon({
        className: '',
        html: '<div class="user-dot" title="Tu ubicación"></div>',
        iconSize: [18, 18],
        iconAnchor: [9, 9]
      });
      this.userMarker = L.marker([pos.lat, pos.lng], { icon, zIndexOffset: 900 })
        .addTo(this.layers.markers)
        .bindPopup('<strong>Tu ubicación</strong><br/><small>Tocá el mapa para moverla</small>');
    } else {
      this.userMarker.setLatLng([pos.lat, pos.lng]);
    }
    if (pan) {
      this.map.setView([pos.lat, pos.lng], Math.max(this.map.getZoom(), 14), { animate: true });
    }
  }

  setDestination(dest) {
    if (this.destMarker) {
      this.layers.markers.removeLayer(this.destMarker);
      this.destMarker = null;
    }
    if (!dest) return;

    const icon = L.divIcon({
      className: '',
      html: '<div class="dest-pin">📍</div>',
      iconSize: [24, 24],
      iconAnchor: [12, 22]
    });
    this.destMarker = L.marker([dest.lat, dest.lng], { icon, zIndexOffset: 850 })
      .addTo(this.layers.markers)
      .bindPopup(`<strong>Destino</strong><br/>${dest.name}`);
  }

  // Dibuja la polilínea y flechas direccionales para indicar claramente hacia dónde va cada recorrido
  _drawRouteDirection(layerGroup, path, color, label, isDimmed = false) {
    layerGroup.clearLayers();
    if (!path || path.length < 2) return;

    // Halo blanco sutil para máximo contraste sobre calles
    L.polyline(path, {
      color: '#ffffff',
      weight: isDimmed ? 5 : 8,
      opacity: isDimmed ? 0.35 : 0.85,
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(layerGroup);

    // Línea principal verde o roja
    L.polyline(path, {
      color,
      weight: isDimmed ? 3 : 5,
      opacity: isDimmed ? 0.35 : 0.92,
      lineCap: 'round',
      lineJoin: 'round'
    })
      .bindTooltip(label, { sticky: true })
      .addTo(layerGroup);

    // Flechas direccionales espaciadas a lo largo del recorrido
    let distanceSinceArrow = 350;
    const arrowSpacing = 700; // una flecha cada ~7 cuadras

    for (let i = 0; i < path.length - 1; i++) {
      const [lat1, lng1] = path[i];
      const [lat2, lng2] = path[i + 1];
      const segLen = haversineMeters(lat1, lng1, lat2, lng2);
      if (segLen < 10) continue;

      const bearing = calculateBearing(lat1, lng1, lat2, lng2);
      let walked = 0;

      while (distanceSinceArrow + (segLen - walked) >= arrowSpacing) {
        const step = arrowSpacing - distanceSinceArrow;
        walked += step;
        const frac = walked / segLen;
        const aLat = lat1 + (lat2 - lat1) * frac;
        const aLng = lng1 + (lng2 - lng1) * frac;

        const arrowHtml = `
          <div class="route-arrow-icon" style="transform: rotate(${bearing}deg); opacity: ${isDimmed ? 0.4 : 1};">
            <svg width="18" height="18" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" fill="#ffffff" stroke="${color}" stroke-width="2.2"/>
              <path d="M12 6 L17 15 L12 12.8 L7 15 Z" fill="${color}"/>
            </svg>
          </div>
        `;
        const icon = L.divIcon({
          className: '',
          html: arrowHtml,
          iconSize: [18, 18],
          iconAnchor: [9, 9]
        });
        L.marker([aLat, aLng], { icon, interactive: false }).addTo(layerGroup);
        distanceSinceArrow = 0;
      }
      distanceSinceArrow += segLen - walked;
    }
  }

  renderLine(line, { activeDir = null, hideOtherRoute = false, nearestStopId = null, fitBounds = false } = {}) {
    this.layers.ida.clearLayers();
    this.layers.vuelta.clearLayers();
    this.layers.stops.clearLayers();
    if (!line) return;

    const showIda = !(hideOtherRoute && activeDir === 'vuelta');
    const showVuelta = !(hideOtherRoute && activeDir === 'ida');

    if (showIda) {
      this._drawRouteDirection(
        this.layers.ida,
        line.ida.path,
        line.ida.color,
        `Línea ${line.number} · Ida (${line.ida.label})`,
        Boolean(activeDir === 'vuelta' && !hideOtherRoute)
      );
    }

    if (showVuelta) {
      this._drawRouteDirection(
        this.layers.vuelta,
        line.vuelta.path,
        line.vuelta.color,
        `Línea ${line.number} · Vuelta (${line.vuelta.label})`,
        Boolean(activeDir === 'ida' && !hideOtherRoute)
      );
    }

    // Mostrar paradas del sentido activo (o ambas si no hay sentido elegido)
    const dirsToDrawStops = activeDir ? [activeDir] : ['ida', 'vuelta'];
    for (const dirKey of dirsToDrawStops) {
      const route = line[dirKey];
      for (const stop of route.stops) {
        const isNearest = stop.id === nearestStopId;
        const icon = L.divIcon({
          className: '',
          html: `<div class="stop-pin ${isNearest ? 'nearest' : ''}" style="border-color: ${isNearest ? route.color : '#334155'}"></div>`,
          iconSize: isNearest ? [18, 18] : [12, 12],
          iconAnchor: isNearest ? [9, 9] : [6, 6]
        });
        L.marker([stop.lat, stop.lng], { icon, zIndexOffset: isNearest ? 700 : 300 })
          .addTo(this.layers.stops)
          .bindPopup(
            `<strong>${isNearest ? '⭐ Tu parada más cercana' : 'Parada'}</strong><br/>${stop.name}<br/><small>Línea ${line.number} · ${route.label}</small>`
          );
      }
    }

    if (fitBounds) {
      const allCoords = [];
      if (showIda) allCoords.push(...line.ida.path);
      if (showVuelta) allCoords.push(...line.vuelta.path);
      if (allCoords.length > 0) {
        this.map.fitBounds(L.latLngBounds(allCoords), { padding: [50, 50] });
      }
    }
  }

  renderBuses(vehicles, { visible = false, activeDir = null, hideOtherRoute = false } = {}) {
    this.layers.buses.clearLayers();
    if (!visible || !vehicles || vehicles.length === 0) return;

    for (const v of vehicles) {
      if (hideOtherRoute && activeDir && v.direction !== activeDir) continue;

      const isIda = v.direction === 'ida';
      const cls = isIda ? 'bus-marker-ida' : 'bus-marker-vuelta';
      const icon = L.divIcon({
        className: '',
        html: `<div class="bus-marker ${cls}">🚌 ${v.line}</div>`,
        iconSize: [54, 24],
        iconAnchor: [27, 12]
      });

      const freshness = v.ageSec <= 20 ? `GPS hace ${v.ageSec} s` : `Señal hace ${v.ageSec} s`;
      const sourceLabel = v.source === 'gcba-live' ? 'GCBA En Vivo' : 'Simulador';

      L.marker([v.lat, v.lng], { icon, zIndexOffset: 800 })
        .addTo(this.layers.buses)
        .bindPopup(
          `<strong>Colectivo ${v.line}</strong> (Interno ${v.interno})<br/>
           Sentido: <strong>${v.directionLabel}</strong><br/>
           Velocidad: ${v.speedKmh} km/h · ${freshness}<br/>
           <small>Fuente: ${sourceLabel}</small>`
        );
    }
  }

  clearBuses() {
    this.layers.buses.clearLayers();
  }
}
