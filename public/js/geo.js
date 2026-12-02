// Utilidades geográficas para CABA y AMBA

export const AT_STOP_THRESHOLD_METERS = 35;
export const METERS_PER_CUADRA = 100;

export function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatCuadras(meters) {
  if (meters <= AT_STOP_THRESHOLD_METERS) {
    return 'Ya estás en la parada';
  }
  const cuadras = meters / METERS_PER_CUADRA;
  if (cuadras < 0.75) {
    return `a menos de 1 cuadra (${Math.round(meters)} m)`;
  }
  const rounded = Math.round(cuadras * 2) / 2; // pasos de 0.5 cuadras si es chico
  if (rounded === 1) return 'a 1 cuadra';
  if (rounded < 5 && rounded % 1 !== 0) return `a ${rounded.toString().replace('.', ',')} cuadras`;
  return `a ${Math.round(cuadras)} cuadras`;
}

export function calculateBearing(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const toDeg = (r) => (r * 180) / Math.PI;
  const y = Math.sin(toRad(lng2 - lng1)) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(toRad(lng2 - lng1));
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

// Calcula la distancia acumulada desde el inicio del recorrido hasta el punto más cercano del path
export function projectPointOnPath(lat, lng, path) {
  let bestDist = Infinity;
  let bestAlong = 0;
  let totalLen = 0;

  for (let i = 0; i < path.length - 1; i++) {
    const [aLat, aLng] = path[i];
    const [bLat, bLng] = path[i + 1];
    const segLen = haversineMeters(aLat, aLng, bLat, bLng);

    const dx = bLat - aLat;
    const dy = bLng - aLng;
    const denom = dx * dx + dy * dy;
    let t = denom > 0 ? ((lat - aLat) * dx + (lng - aLng) * dy) / denom : 0;
    t = Math.max(0, Math.min(1, t));

    const projLat = aLat + t * dx;
    const projLng = aLng + t * dy;
    const d = haversineMeters(lat, lng, projLat, projLng);

    if (d < bestDist) {
      bestDist = d;
      bestAlong = totalLen + segLen * t;
    }
    totalLen += segLen;
  }

  return {
    distanceToPath: bestDist,
    alongMeters: bestAlong,
    totalMeters: totalLen
  };
}

export function findNearestStop(lat, lng, stops) {
  let nearest = null;
  let minMeters = Infinity;
  let index = -1;

  stops.forEach((stop, idx) => {
    const d = haversineMeters(lat, lng, stop.lat, stop.lng);
    if (d < minMeters) {
      minMeters = d;
      nearest = stop;
      index = idx;
    }
  });

  return {
    stop: nearest,
    distanceMeters: minMeters,
    index,
    atStop: minMeters <= AT_STOP_THRESHOLD_METERS
  };
}

// Determina qué sentido (ida verde o vuelta roja) conviene tomar según ubicación actual y destino
export function recommendDirection(line, userPos, destPos) {
  if (!line || !userPos) return null;

  if (!destPos) {
    // Sin destino: devuelve la parada más cercana de cada sentido
    const idaNear = findNearestStop(userPos.lat, userPos.lng, line.ida.stops);
    const vueltaNear = findNearestStop(userPos.lat, userPos.lng, line.vuelta.stops);
    return {
      recommendedDir: null,
      ida: idaNear,
      vuelta: vueltaNear
    };
  }

  const candidates = ['ida', 'vuelta'].map((dirKey) => {
    const route = line[dirKey];
    const userProj = projectPointOnPath(userPos.lat, userPos.lng, route.path);
    const destProj = projectPointOnPath(destPos.lat, destPos.lng, route.path);
    const board = findNearestStop(userPos.lat, userPos.lng, route.stops);
    const alight = findNearestStop(destPos.lat, destPos.lng, route.stops);
    const forwardMeters = destProj.alongMeters - userProj.alongMeters;
    const movesForward = forwardMeters > 120;

    return {
      dirKey,
      board,
      alight,
      forwardMeters,
      movesForward,
      walkScore: board.distanceMeters + alight.distanceMeters
    };
  });

  // Priorizar el sentido en el que el recorrido avanza hacia el destino
  const forwardCandidates = candidates.filter((c) => c.movesForward);
  let winner;
  if (forwardCandidates.length === 1) {
    winner = forwardCandidates[0];
  } else if (forwardCandidates.length === 2) {
    winner = forwardCandidates.sort((a, b) => a.walkScore - b.walkScore)[0];
  } else {
    // Si ambos dan negativo (destino muy cerca del origen), elegir el de mayor avance relativo
    winner = candidates.sort((a, b) => b.forwardMeters - a.forwardMeters)[0];
  }

  return {
    recommendedDir: winner.dirKey,
    board: winner.board,
    alight: winner.alight,
    rideDistanceMeters: Math.max(0, winner.forwardMeters),
    ida: candidates[0].board,
    vuelta: candidates[1].board
  };
}

// Estima distancia en ruta y tiempo de llegada de cada colectivo hacia la parada del usuario
export function computeIncomingBuses(vehicles, line, activeDir, boardStop) {
  if (!vehicles || !line || !activeDir || !boardStop) return [];

  const route = line[activeDir];
  const stopProj = projectPointOnPath(boardStop.lat, boardStop.lng, route.path);

  return vehicles
    .filter((v) => v.direction === activeDir)
    .map((v) => {
      const busProj = projectPointOnPath(v.lat, v.lng, route.path);
      const remainingMeters = stopProj.alongMeters - busProj.alongMeters;
      const speedMs = Math.max(3.5, ((v.speedKmh || 18) * 1000) / 3600);
      const etaMin = Math.max(1, Math.round(remainingMeters / speedMs / 60));

      return {
        ...v,
        remainingMeters,
        approaching: remainingMeters >= -40,
        etaMin,
        cuadrasAway: Math.max(0, Math.round(remainingMeters / METERS_PER_CUADRA))
      };
    })
    .filter((v) => v.approaching)
    .sort((a, b) => a.remainingMeters - b.remainingMeters);
}
