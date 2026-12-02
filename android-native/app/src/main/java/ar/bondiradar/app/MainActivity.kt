package ar.bondiradar.app

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.*
import android.graphics.drawable.BitmapDrawable
import android.location.LocationManager
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.outlined.StarBorder
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import org.osmdroid.config.Configuration
import org.osmdroid.tileprovider.tilesource.TileSourceFactory
import org.osmdroid.util.GeoPoint
import org.osmdroid.views.MapView
import org.osmdroid.views.overlay.Marker
import org.osmdroid.views.overlay.Polyline

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        Configuration.getInstance().userAgentValue = packageName
        setContent {
            MaterialTheme {
                BondiRadarNativeApp()
            }
        }
    }
}

@Composable
fun BondiRadarNativeApp() {
    val context = LocalContext.current
    val prefs = remember { context.getSharedPreferences("bondiradar_prefs", Context.MODE_PRIVATE) }
    val scope = rememberCoroutineScope()

    var favorites by remember {
        mutableStateOf(
            prefs.getStringSet("favs", setOf("152", "60", "39"))?.toList()?.sorted() ?: listOf("152", "60", "39")
        )
    }
    var clientId by remember { mutableStateOf(prefs.getString("gcba_id", BuildConfig.GCBA_CLIENT_ID) ?: "") }
    var clientSecret by remember { mutableStateOf(prefs.getString("gcba_secret", BuildConfig.GCBA_CLIENT_SECRET) ?: "") }
    var showApiDialog by remember { mutableStateOf(false) }

    // Catálogo: arranca con las líneas base y se reemplaza por el GTFS oficial
    // (assets/gtfs-lines.json, ~1050 ramales) apenas termina de cargar.
    var allLines by remember { mutableStateOf(BondiCatalog.lines) }
    var lineCatalogLoading by remember { mutableStateOf(true) }
    LaunchedEffect(Unit) {
        val gtfs = BondiGtfs.load(context)
        if (gtfs.isNotEmpty()) allLines = gtfs
        lineCatalogLoading = false
    }

    var lineQuery by remember { mutableStateOf("") }
    var destQuery by remember { mutableStateOf("") }
    var destSuggestions by remember { mutableStateOf<List<PlaceResult>>(emptyList()) }

    var selectedLine by remember { mutableStateOf<BusLine?>(null) }
    var destPlace by remember { mutableStateOf<PlaceResult?>(null) }
    var userPos by remember { mutableStateOf(LatLngPoint(-34.5956, -58.3935)) }
    var activeDir by remember { mutableStateOf<String?>(null) }
    var hideOtherRoute by remember { mutableStateOf(false) }
    var showBuses by remember { mutableStateOf(false) }
    var vehicles by remember { mutableStateOf<List<LiveVehicle>>(emptyList()) }

    val locPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            fetchLastAndroidLocation(context)?.let { userPos = it }
        }
    }

    LaunchedEffect(Unit) {
        if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
            fetchLastAndroidLocation(context)?.let { userPos = it }
        } else {
            locPermissionLauncher.launch(Manifest.permission.ACCESS_FINE_LOCATION)
        }
    }

    // Recomendación automática cuando hay destino
    val recommendation = remember(selectedLine, userPos, destPlace) {
        selectedLine?.let { BondiGeo.recommendDirection(it, userPos, destPlace) }
    }
    LaunchedEffect(recommendation?.recommendedDir) {
        if (destPlace != null && recommendation?.recommendedDir != null) {
            activeDir = recommendation.recommendedDir
        }
    }

    // Polling de colectivos cada 5 segundos cuando está activado
    LaunchedEffect(selectedLine, showBuses, clientId, clientSecret) {
        if (!showBuses || selectedLine == null) {
            vehicles = emptyList()
            return@LaunchedEffect
        }
        while (true) {
            vehicles = BondiApi.fetchVehicles(selectedLine!!, clientId, clientSecret)
            delay(5000L)
        }
    }

    // Autocompletado de destino
    LaunchedEffect(destQuery) {
        if (destQuery.length < 2) {
            destSuggestions = emptyList()
        } else {
            delay(250L)
            destSuggestions = BondiApi.searchDestination(destQuery)
        }
    }

    val lineMatches = remember(lineQuery, allLines) {
        if (lineQuery.isBlank()) emptyList()
        else allLines.filter {
            it.number.contains(lineQuery, ignoreCase = true) ||
                it.name.contains(lineQuery, ignoreCase = true) ||
                it.corridor.contains(lineQuery, ignoreCase = true)
        }.sortedBy { it.number.length }.take(25)
    }

    Box(modifier = Modifier.fillMaxSize()) {
        // Mapa nativo OpenStreetMap con rutas Ida (verde) / Vuelta (roja) + flechas + colectivos
        AndroidView(
            modifier = Modifier.fillMaxSize(),
            factory = { ctx ->
                MapView(ctx).apply {
                    setTileSource(TileSourceFactory.MAPNIK)
                    setMultiTouchControls(true)
                    controller.setZoom(14.0)
                    controller.setCenter(GeoPoint(userPos.lat, userPos.lng))
                }
            },
            update = { mapView ->
                mapView.overlays.clear()

                // Dibujar rutas Ida (verde) y Vuelta (roja) con flechas direccionales
                selectedLine?.let { line ->
                    val showIda = !(hideOtherRoute && activeDir == "vuelta")
                    val showVuelta = !(hideOtherRoute && activeDir == "ida")

                    if (showIda) {
                        addRouteWithArrows(context, mapView, line.ida, dimmed = activeDir == "vuelta")
                    }
                    if (showVuelta) {
                        addRouteWithArrows(context, mapView, line.vuelta, dimmed = activeDir == "ida")
                    }
                }

                // Marcador de ubicación del usuario
                val userMarker = Marker(mapView).apply {
                    position = GeoPoint(userPos.lat, userPos.lng)
                    title = "Tu ubicación"
                    setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_CENTER)
                }
                mapView.overlays.add(userMarker)

                // Marcador de destino
                destPlace?.let { d ->
                    val destMarker = Marker(mapView).apply {
                        position = GeoPoint(d.lat, d.lng)
                        title = "Destino: ${d.name}"
                    }
                    mapView.overlays.add(destMarker)
                }

                // Colectivos en vivo sobre la ruta
                if (showBuses) {
                    vehicles.forEach { v ->
                        if (hideOtherRoute && activeDir != null && v.direction != activeDir) return@forEach
                        val color = if (v.direction == "ida") BondiCatalog.COLOR_IDA else BondiCatalog.COLOR_VUELTA
                        val busMarker = Marker(mapView).apply {
                            position = GeoPoint(v.lat, v.lng)
                            title = "Línea ${v.line} · ${v.directionLabel}"
                            snippet = "Interno ${v.interno} · ${v.speedKmh} km/h · GPS hace ${v.ageSec}s"
                            icon = createBusBadgeDrawable(context, v.line, color)
                            setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_CENTER)
                        }
                        mapView.overlays.add(busMarker)
                    }
                }
                mapView.invalidate()
            }
        )

        // Panel superior flotante (Buscador + Destino + Favoritos)
        Card(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .fillMaxWidth()
                .padding(12.dp)
                .statusBarsPadding(),
            shape = RoundedCornerShape(16.dp),
            colors = CardDefaults.cardColors(containerColor = Color.White.copy(alpha = 0.96f)),
            elevation = CardDefaults.cardElevation(defaultElevation = 8.dp)
        ) {
            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("BondiRadar Android", fontWeight = FontWeight.ExtraBold, fontSize = 16.sp)
                    Row {
                        IconButton(onClick = { fetchLastAndroidLocation(context)?.let { userPos = it } }) {
                            Icon(Icons.Default.MyLocation, contentDescription = "Mi ubicación")
                        }
                        IconButton(onClick = { showApiDialog = true }) {
                            Icon(Icons.Default.Settings, contentDescription = "Configurar API GCBA")
                        }
                    }
                }

                OutlinedTextField(
                    value = lineQuery,
                    onValueChange = { lineQuery = it },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    placeholder = {
                        Text(
                            if (lineCatalogLoading) "Cargando recorridos oficiales..."
                            else "¿Qué colectivo tomás? Ej: 152, 60, 39..."
                        )
                    },
                    supportingText = {
                        if (!lineCatalogLoading) {
                            Text("${allLines.size} ramales oficiales de CABA y AMBA", fontSize = 11.sp)
                        }
                    }
                )

                if (lineMatches.isNotEmpty() && selectedLine?.number != lineQuery) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(Color(0xFFF8FAFC), RoundedCornerShape(10.dp))
                    ) {
                        lineMatches.forEach { l ->
                            Text(
                                text = "🚌 ${l.number} — ${l.name}",
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        selectedLine = l
                                        lineQuery = l.number
                                        activeDir = null
                                        hideOtherRoute = false
                                    }
                                    .padding(10.dp),
                                fontWeight = FontWeight.SemiBold
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = destQuery,
                    onValueChange = { destQuery = it },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    placeholder = { Text("¿A dónde vas? (opcional)") }
                )

                if (destSuggestions.isNotEmpty()) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(Color(0xFFF8FAFC), RoundedCornerShape(10.dp))
                    ) {
                        destSuggestions.forEach { place ->
                            Text(
                                text = "📍 ${place.name}",
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        destPlace = place
                                        destQuery = place.name
                                        destSuggestions = emptyList()
                                    }
                                    .padding(10.dp),
                                fontSize = 13.sp
                            )
                        }
                    }
                }

                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Favoritos:", fontSize = 12.sp, color = Color.Gray)
                    favorites.forEach { fav ->
                        FilterChip(
                            selected = selectedLine?.number == fav,
                            onClick = {
                                (allLines.find { it.number == fav }
                                    ?: allLines.firstOrNull { it.number.startsWith(fav) })?.let {
                                    selectedLine = it
                                    lineQuery = it.number
                                    activeDir = null
                                    hideOtherRoute = false
                                }
                            },
                            label = { Text("★ $fav") }
                        )
                    }
                }
            }
        }

        // Tarjeta inferior del recorrido activo
        selectedLine?.let { line ->
            val nearest = when (activeDir) {
                "ida" -> recommendation?.idaNearest
                "vuelta" -> recommendation?.vueltaNearest
                else -> null
            }
            val isFav = favorites.contains(line.number)

            Card(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .padding(12.dp)
                    .navigationBarsPadding(),
                shape = RoundedCornerShape(18.dp),
                colors = CardDefaults.cardColors(containerColor = Color.White.copy(alpha = 0.97f)),
                elevation = CardDefaults.cardElevation(defaultElevation = 10.dp)
            ) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column {
                            Text("Línea ${line.number} · ${line.name}", fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Text(line.ramal, fontSize = 12.sp, color = Color.Gray)
                        }
                        IconButton(onClick = {
                            val updated = if (isFav) favorites - line.number else (favorites + line.number).distinct()
                            favorites = updated
                            prefs.edit().putStringSet("favs", updated.toSet()).apply()
                        }) {
                            Icon(
                                if (isFav) Icons.Filled.Star else Icons.Outlined.StarBorder,
                                contentDescription = "Favorito",
                                tint = if (isFav) Color(0xFFEAB308) else Color.Gray
                            )
                        }
                    }

                    // Selector Ida (verde) / Vuelta (roja)
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { activeDir = "ida" },
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (activeDir == "ida") Color(0xFF16A34A) else Color(0xFFDCFCE7),
                                contentColor = if (activeDir == "ida") Color.White else Color(0xFF166534)
                            )
                        ) {
                            Text("Ida → ${line.ida.label.removePrefix("Hacia ")}", maxLines = 1, fontSize = 12.sp)
                        }
                        Button(
                            onClick = { activeDir = "vuelta" },
                            modifier = Modifier.weight(1f),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (activeDir == "vuelta") Color(0xFFDC2626) else Color(0xFFFEE2E2),
                                contentColor = if (activeDir == "vuelta") Color.White else Color(0xFF991B1B)
                            )
                        ) {
                            Text("Vuelta → ${line.vuelta.label.removePrefix("Hacia ")}", maxLines = 1, fontSize = 12.sp)
                        }
                    }

                    // Estado de parada ("Ya estás en la parada" o "Estás a X cuadras")
                    val statusBg = if (nearest?.atStop == true) Color(0xFFDCFCE7) else Color(0xFFF1F5F9)
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .background(statusBg, RoundedCornerShape(12.dp))
                            .padding(10.dp)
                    ) {
                        val headline = when {
                            nearest == null -> "Verde = Ida · Roja = Vuelta (seguí las flechas)"
                            nearest.atStop -> "✅ Ya estás en la parada"
                            else -> "🚶 Estás ${BondiGeo.formatCuadras(nearest.distanceMeters)} de tu parada"
                        }
                        Text(headline, fontWeight = FontWeight.Bold, fontSize = 14.sp)
                        if (nearest != null) {
                            Text("Parada: ${nearest.stop.name}", fontSize = 12.sp, color = Color(0xFF475569))
                        }
                    }

                    // Botón: Mostrar colectivos en la ruta
                    Button(
                        onClick = { showBuses = !showBuses },
                        modifier = Modifier.fillMaxWidth(),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = if (showBuses) Color(0xFF16A34A) else Color(0xFF0F172A)
                        )
                    ) {
                        Text(if (showBuses) "🟢 Ocultar colectivos en la ruta" else "🚌 Mostrar colectivos en la ruta")
                    }

                    // Botón: Quitar la ruta que no te corresponde
                    if (activeDir != null) {
                        val otherLabel = if (activeDir == "ida") "Vuelta (roja)" else "Ida (verde)"
                        OutlinedButton(
                            onClick = { hideOtherRoute = !hideOtherRoute },
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(if (hideOtherRoute) "👁️ Volver a mostrar $otherLabel" else "✂️ Quitar ruta $otherLabel del mapa")
                        }
                    }
                }
            }
        }
    }

    if (showApiDialog) {
        var tempId by remember { mutableStateOf(clientId) }
        var tempSecret by remember { mutableStateOf(clientSecret) }
        AlertDialog(
            onDismissRequest = { showApiDialog = false },
            title = { Text("API Transporte GCBA") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Pegá tus credenciales para activar GPS en vivo:", fontSize = 13.sp)
                    OutlinedTextField(value = tempId, onValueChange = { tempId = it }, label = { Text("Client ID") })
                    OutlinedTextField(value = tempSecret, onValueChange = { tempSecret = it }, label = { Text("Client Secret") })
                }
            },
            confirmButton = {
                Button(onClick = {
                    clientId = tempId.trim()
                    clientSecret = tempSecret.trim()
                    prefs.edit().putString("gcba_id", clientId).putString("gcba_secret", clientSecret).apply()
                    showApiDialog = false
                    if (showBuses && selectedLine != null) {
                        scope.launch { vehicles = BondiApi.fetchVehicles(selectedLine!!, clientId, clientSecret) }
                    }
                }) { Text("Guardar") }
            },
            dismissButton = {
                TextButton(onClick = { showApiDialog = false }) { Text("Cancelar") }
            }
        )
    }
}

private fun addRouteWithArrows(context: Context, mapView: MapView, dir: RouteDirection, dimmed: Boolean) {
    val poly = Polyline().apply {
        setPoints(dir.path.map { GeoPoint(it.lat, it.lng) })
        outlinePaint.color = if (dimmed) (dir.colorInt and 0x00FFFFFF) or 0x55000000 else dir.colorInt
        outlinePaint.strokeWidth = if (dimmed) 8f else 13f
        outlinePaint.strokeCap = Paint.Cap.ROUND
    }
    mapView.overlays.add(poly)

    // Flechas direccionales en el punto medio de cada tramo
    for (i in 0 until dir.path.size - 1) {
        val a = dir.path[i]
        val b = dir.path[i + 1]
        val midLat = (a.lat + b.lat) / 2.0
        val midLng = (a.lng + b.lng) / 2.0
        val bearing = BondiGeo.calculateBearing(a.lat, a.lng, b.lat, b.lng)

        val arrowMarker = Marker(mapView).apply {
            position = GeoPoint(midLat, midLng)
            rotation = -bearing
            icon = createArrowDrawable(context, dir.colorInt)
            setAnchor(Marker.ANCHOR_CENTER, Marker.ANCHOR_CENTER)
            infoWindow = null
        }
        mapView.overlays.add(arrowMarker)
    }
}

private fun createArrowDrawable(context: Context, colorInt: Int): BitmapDrawable {
    val size = 44
    val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    val bgPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.White.hashCode(); style = Paint.Style.FILL }
    bgPaint.color = android.graphics.Color.WHITE
    val borderPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = colorInt; style = Paint.Style.STROKE; strokeWidth = 4f }
    val arrowPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = colorInt; style = Paint.Style.FILL }

    canvas.drawCircle(size / 2f, size / 2f, 18f, bgPaint)
    canvas.drawCircle(size / 2f, size / 2f, 18f, borderPaint)

    val path = Path().apply {
        moveTo(size / 2f, 10f)
        lineTo(31f, 30f)
        lineTo(size / 2f, 25f)
        lineTo(13f, 30f)
        close()
    }
    canvas.drawPath(path, arrowPaint)
    return BitmapDrawable(context.resources, bmp)
}

private fun createBusBadgeDrawable(context: Context, lineNum: String, colorInt: Int): BitmapDrawable {
    val w = 110
    val h = 52
    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    val rect = RectF(4f, 4f, w - 4f, h - 4f)
    val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = colorInt }
    val stroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = android.graphics.Color.WHITE
        style = Paint.Style.STROKE
        strokeWidth = 5f
    }
    val textPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = android.graphics.Color.WHITE
        textSize = 26f
        typeface = Typeface.DEFAULT_BOLD
        textAlign = Paint.Align.CENTER
    }
    canvas.drawRoundRect(rect, 24f, 24f, fill)
    canvas.drawRoundRect(rect, 24f, 24f, stroke)
    canvas.drawText(lineNum, w / 2f, h / 2f + 9f, textPaint)
    return BitmapDrawable(context.resources, bmp)
}

@Suppress("MissingPermission")
private fun fetchLastAndroidLocation(context: Context): LatLngPoint? {
    val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager ?: return null
    val providers = listOf(LocationManager.GPS_PROVIDER, LocationManager.NETWORK_PROVIDER)
    for (p in providers) {
        val loc = runCatching { lm.getLastKnownLocation(p) }.getOrNull()
        if (loc != null) return LatLngPoint(loc.latitude, loc.longitude)
    }
    return null
}
