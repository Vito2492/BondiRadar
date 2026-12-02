package ar.bondiradar.app

import android.content.Context
import android.util.JsonReader
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Carga las líneas oficiales del GTFS de CABA/AMBA desde assets/gtfs-lines.json
 * (el mismo archivo que usa la versión web, generado con `npm run import:gtfs`).
 *
 * Se parsea en streaming con JsonReader en vez de leer los ~13 MB a un String y
 * armar el árbol entero: así el pico de memoria queda en unos pocos MB y la app
 * no se traba al arrancar ni revienta en un celular modesto.
 */
object BondiGtfs {
    const val ASSET_NAME = "gtfs-lines.json"

    suspend fun load(context: Context): List<BusLine> = withContext(Dispatchers.IO) {
        try {
            context.assets.open(ASSET_NAME).use { input ->
                JsonReader(input.bufferedReader(Charsets.UTF_8)).use { reader ->
                    val lines = ArrayList<BusLine>(1100)
                    reader.beginArray()
                    while (reader.hasNext()) {
                        readLine(reader)?.let { lines.add(it) }
                    }
                    reader.endArray()
                    lines
                }
            }
        } catch (e: Exception) {
            // Si el asset no está o está corrupto, la app sigue con el catálogo base.
            emptyList()
        }
    }

    private fun readLine(reader: JsonReader): BusLine? {
        var id = ""
        var number = ""
        var name = ""
        var corridor = ""
        var ramal = ""
        var ida: RouteDirection? = null
        var vuelta: RouteDirection? = null

        reader.beginObject()
        while (reader.hasNext()) {
            when (reader.nextName()) {
                "id" -> id = reader.nextString()
                "number" -> number = reader.nextString()
                "name" -> name = reader.nextString()
                "corridor" -> corridor = reader.nextString()
                "ramal" -> ramal = reader.nextString()
                "ida" -> ida = readDirection(reader, "ida", BondiCatalog.COLOR_IDA)
                "vuelta" -> vuelta = readDirection(reader, "vuelta", BondiCatalog.COLOR_VUELTA)
                else -> reader.skipValue()
            }
        }
        reader.endObject()

        val i = ida ?: return null
        val v = vuelta ?: return null
        if (number.isBlank()) return null

        return BusLine(
            id = id.ifBlank { number },
            number = number,
            name = name.ifBlank { number },
            corridor = corridor,
            ramal = ramal.ifBlank { "Ramal único" },
            ida = i,
            vuelta = v
        )
    }

    private fun readDirection(reader: JsonReader, key: String, colorInt: Int): RouteDirection? {
        var label = ""
        var path: List<LatLngPoint> = emptyList()
        var stops: List<BusStop> = emptyList()

        reader.beginObject()
        while (reader.hasNext()) {
            when (reader.nextName()) {
                "label" -> label = reader.nextString()
                "path" -> path = readPath(reader)
                "stops" -> stops = readStops(reader)
                else -> reader.skipValue()
            }
        }
        reader.endObject()

        if (path.size < 2) return null
        return RouteDirection(
            key = key,
            label = label.ifBlank { if (key == "ida") "Ida" else "Vuelta" },
            colorInt = colorInt,
            path = path,
            stops = stops
        )
    }

    /** path viene como [[lat, lng], [lat, lng], ...] */
    private fun readPath(reader: JsonReader): List<LatLngPoint> {
        val out = ArrayList<LatLngPoint>(96)
        reader.beginArray()
        while (reader.hasNext()) {
            reader.beginArray()
            val lat = if (reader.hasNext()) reader.nextDouble() else 0.0
            val lng = if (reader.hasNext()) reader.nextDouble() else 0.0
            while (reader.hasNext()) reader.skipValue()
            reader.endArray()
            out.add(LatLngPoint(lat, lng))
        }
        reader.endArray()
        return out
    }

    private fun readStops(reader: JsonReader): List<BusStop> {
        val out = ArrayList<BusStop>(64)
        reader.beginArray()
        while (reader.hasNext()) {
            var id = ""
            var name = "Parada"
            var lat = 0.0
            var lng = 0.0
            reader.beginObject()
            while (reader.hasNext()) {
                when (reader.nextName()) {
                    "id" -> id = reader.nextString()
                    "name" -> name = reader.nextString()
                    "lat" -> lat = reader.nextDouble()
                    "lng" -> lng = reader.nextDouble()
                    else -> reader.skipValue()
                }
            }
            reader.endObject()
            out.add(BusStop(id = id, name = name, lat = lat, lng = lng))
        }
        reader.endArray()
        return out
    }
}
