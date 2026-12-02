package ar.bondiradar.app

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

object BondiApi {
    // Consulta posiciones reales a API Transporte GCBA; si no hay credenciales o falla, usa simulador
    suspend fun fetchVehicles(
        line: BusLine,
        clientId: String,
        clientSecret: String
    ): List<LiveVehicle> = withContext(Dispatchers.IO) {
        if (clientId.isBlank() || clientSecret.isBlank()) {
            return@withContext BondiGeo.buildSimulatedVehicles(line)
        }
        try {
            val urlStr =
                "https://apitransporte.buenosaires.gob.ar/colectivos/vehiclePositionsSimple" +
                    "?client_id=${URLEncoder.encode(clientId, "UTF-8")}" +
                    "&client_secret=${URLEncoder.encode(clientSecret, "UTF-8")}"
            val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                connectTimeout = 6000
                readTimeout = 6000
                setRequestProperty("Accept", "application/json")
            }
            if (conn.responseCode == 200) {
                val raw = conn.inputStream.bufferedReader().use { it.readText() }
                val arr = JSONArray(raw)
                val nowSec = System.currentTimeMillis() / 1000L
                val matched = mutableListOf<LiveVehicle>()
                val target = line.number.trim().uppercase()

                for (i in 0 until arr.length()) {
                    val o = arr.getJSONObject(i)
                    val routeName = o.optString("route_short_name", "").trim().uppercase()
                    if (routeName == target || routeName.startsWith("$target ")) {
                        val ts = o.optLong("timestamp", nowSec)
                        val age = (nowSec - ts).coerceAtLeast(0L).toInt()
                        if (age > 600) continue
                        val dirKey = if (o.optInt("direction", 0) == 1) "vuelta" else "ida"
                        matched.add(
                            LiveVehicle(
                                id = o.optString("id", "$target-$i"),
                                interno = o.optString("id", "N/D").takeLast(4),
                                line = target,
                                direction = dirKey,
                                directionLabel = o.optString("trip_headsign", if (dirKey == "ida") line.ida.label else line.vuelta.label),
                                lat = o.optDouble("latitude"),
                                lng = o.optDouble("longitude"),
                                speedKmh = (o.optDouble("speed", 0.0) * 3.6).toInt(),
                                ageSec = age,
                                isLiveGcba = true
                            )
                        )
                    }
                }
                if (matched.isNotEmpty()) return@withContext matched
            }
        } catch (_: Exception) {
            // Fallback silencioso a modo demo
        }
        BondiGeo.buildSimulatedVehicles(line)
    }

    // Normalizador oficial de direcciones USIG del GCBA + lugares locales
    suspend fun searchDestination(query: String): List<PlaceResult> = withContext(Dispatchers.IO) {
        val q = query.trim()
        if (q.length < 2) return@withContext emptyList()
        val local = BondiCatalog.localPlaces.filter { it.name.contains(q, ignoreCase = true) }.take(4)
        try {
            val urlStr =
                "https://servicios.usig.buenosaires.gob.ar/normalizar/?direccion=${URLEncoder.encode(q, "UTF-8")}&geocodificar=true&maxOptions=5"
            val conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
                connectTimeout = 3500
                readTimeout = 3500
            }
            if (conn.responseCode == 200) {
                val raw = conn.inputStream.bufferedReader().use { it.readText() }
                val arr = JSONObject(raw).optJSONArray("direccionesNormalizadas") ?: JSONArray()
                val usig = mutableListOf<PlaceResult>()
                for (i in 0 until arr.length()) {
                    val d = arr.getJSONObject(i)
                    val coords = d.optJSONObject("coordenadas") ?: continue
                    val x = coords.optDouble("x", Double.NaN)
                    val y = coords.optDouble("y", Double.NaN)
                    if (!x.isNaN() && !y.isNaN()) {
                        usig.add(PlaceResult(d.optString("direccion"), y, x))
                    }
                }
                if (usig.isNotEmpty()) return@withContext (local.take(2) + usig).take(6)
            }
        } catch (_: Exception) {
            // fallback local
        }
        local
    }
}
