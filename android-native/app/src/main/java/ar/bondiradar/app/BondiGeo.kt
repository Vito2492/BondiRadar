package ar.bondiradar.app

import kotlin.math.*

data class NearestStopInfo(
    val stop: BusStop,
    val distanceMeters: Double,
    val atStop: Boolean
)

data class DirectionRecommendation(
    val recommendedDir: String?, // "ida" | "vuelta" | null
    val idaNearest: NearestStopInfo,
    val vueltaNearest: NearestStopInfo
)

object BondiGeo {
    const val AT_STOP_METERS = 35.0
    const val METERS_PER_CUADRA = 100.0

    fun haversineMeters(lat1: Double, lng1: Double, lat2: Double, lng2: Double): Double {
        val r = 6371000.0
        val dLat = Math.toRadians(lat2 - lat1)
        val dLng = Math.toRadians(lng2 - lng1)
        val a = sin(dLat / 2).pow(2) +
            cos(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * sin(dLng / 2).pow(2)
        return 2 * r * atan2(sqrt(a), sqrt(1 - a))
    }

    fun formatCuadras(meters: Double): String {
        if (meters <= AT_STOP_METERS) return "Ya estás en la parada"
        val cuadras = meters / METERS_PER_CUADRA
        if (cuadras < 0.75) return "a menos de 1 cuadra (${meters.roundToInt()} m)"
        val rounded = (cuadras * 2.0).roundToInt() / 2.0
        return when {
            rounded == 1.0 -> "a 1 cuadra"
            rounded < 5.0 && rounded % 1.0 != 0.0 -> "a ${rounded.toString().replace('.', ',')} cuadras"
            else -> "a ${cuadras.roundToInt()} cuadras"
        }
    }

    fun calculateBearing(lat1: Double, lng1: Double, lat2: Double, lng2: Double): Float {
        val y = sin(Math.toRadians(lng2 - lng1)) * cos(Math.toRadians(lat2))
        val x = cos(Math.toRadians(lat1)) * sin(Math.toRadians(lat2)) -
            sin(Math.toRadians(lat1)) * cos(Math.toRadians(lat2)) * cos(Math.toRadians(lng2 - lng1))
        return ((Math.toDegrees(atan2(y, x)) + 360.0) % 360.0).toFloat()
    }

    fun projectAlongMeters(lat: Double, lng: Double, path: List<LatLngPoint>): Double {
        var bestDist = Double.MAX_VALUE
        var bestAlong = 0.0
        var total = 0.0
        for (i in 0 until path.size - 1) {
            val a = path[i]
            val b = path[i + 1]
            val segLen = haversineMeters(a.lat, a.lng, b.lat, b.lng)
            val dx = b.lat - a.lat
            val dy = b.lng - a.lng
            val denom = dx * dx + dy * dy
            val t = if (denom > 0) (((lat - a.lat) * dx + (lng - a.lng) * dy) / denom).coerceIn(0.0, 1.0) else 0.0
            val pLat = a.lat + t * dx
            val pLng = a.lng + t * dy
            val d = haversineMeters(lat, lng, pLat, pLng)
            if (d < bestDist) {
                bestDist = d
                bestAlong = total + segLen * t
            }
            total += segLen
        }
        return bestAlong
    }

    fun findNearestStop(user: LatLngPoint, stops: List<BusStop>): NearestStopInfo {
        var best = stops.first()
        var bestMeters = Double.MAX_VALUE
        for (s in stops) {
            val d = haversineMeters(user.lat, user.lng, s.lat, s.lng)
            if (d < bestMeters) {
                bestMeters = d
                best = s
            }
        }
        return NearestStopInfo(best, bestMeters, bestMeters <= AT_STOP_METERS)
    }

    fun recommendDirection(line: BusLine, user: LatLngPoint, dest: PlaceResult?): DirectionRecommendation {
        val idaNear = findNearestStop(user, line.ida.stops)
        val vueltaNear = findNearestStop(user, line.vuelta.stops)
        if (dest == null) {
            return DirectionRecommendation(null, idaNear, vueltaNear)
        }

        val idaForward = projectAlongMeters(dest.lat, dest.lng, line.ida.path) -
            projectAlongMeters(user.lat, user.lng, line.ida.path)
        val vueltaForward = projectAlongMeters(dest.lat, dest.lng, line.vuelta.path) -
            projectAlongMeters(user.lat, user.lng, line.vuelta.path)

        val recommended = when {
            idaForward > 120 && vueltaForward <= 120 -> "ida"
            vueltaForward > 120 && idaForward <= 120 -> "vuelta"
            idaForward >= vueltaForward -> "ida"
            else -> "vuelta"
        }
        return DirectionRecommendation(recommended, idaNear, vueltaNear)
    }

    fun buildSimulatedVehicles(line: BusLine): List<LiveVehicle> {
        val nowSec = System.currentTimeMillis() / 1000L
        val seed = line.number.toIntOrNull() ?: 100
        val out = mutableListOf<LiveVehicle>()
        listOf(line.ida, line.vuelta).forEach { dir ->
            for (i in 0 until 4) {
                val cycle = 1080L
                val offset = (seed * 37L + i * 270L + if (dir.key == "vuelta") 135L else 0L) % cycle
                val frac = ((nowSec + offset) % cycle).toDouble() / cycle.toDouble()
                val pt = interpolatePath(dir.path, frac)
                out.add(
                    LiveVehicle(
                        id = "${line.number}-${dir.key}-$i",
                        interno = "${100 + ((seed + i * 13) % 89)}",
                        line = line.number,
                        direction = dir.key,
                        directionLabel = dir.label,
                        lat = pt.lat,
                        lng = pt.lng,
                        speedKmh = 18 + ((seed + i * 7) % 14),
                        ageSec = (3 + ((nowSec + i * 5) % 14)).toInt(),
                        isLiveGcba = false
                    )
                )
            }
        }
        return out
    }

    private fun interpolatePath(path: List<LatLngPoint>, fraction: Double): LatLngPoint {
        if (path.size < 2) return path.firstOrNull() ?: LatLngPoint(-34.6037, -58.3816)
        val segs = DoubleArray(path.size - 1)
        var total = 0.0
        for (i in 0 until path.size - 1) {
            segs[i] = haversineMeters(path[i].lat, path[i].lng, path[i + 1].lat, path[i + 1].lng)
            total += segs[i]
        }
        val target = fraction.coerceIn(0.0, 1.0) * total
        var acc = 0.0
        for (i in segs.indices) {
            if (acc + segs[i] >= target || i == segs.lastIndex) {
                val f = if (segs[i] > 0) (target - acc) / segs[i] else 0.0
                val a = path[i]
                val b = path[i + 1]
                return LatLngPoint(a.lat + (b.lat - a.lat) * f, a.lng + (b.lng - a.lng) * f)
            }
            acc += segs[i]
        }
        return path.first()
    }
}
