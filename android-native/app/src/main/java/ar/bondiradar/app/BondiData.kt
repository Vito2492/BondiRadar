package ar.bondiradar.app

data class LatLngPoint(val lat: Double, val lng: Double)

data class BusStop(
    val id: String,
    val name: String,
    val lat: Double,
    val lng: Double
)

data class RouteDirection(
    val key: String, // "ida" | "vuelta"
    val label: String,
    val colorInt: Int,
    val path: List<LatLngPoint>,
    val stops: List<BusStop>
)

data class BusLine(
    val id: String,
    val number: String,
    val name: String,
    val corridor: String,
    val ramal: String,
    val ida: RouteDirection,
    val vuelta: RouteDirection
)

data class LiveVehicle(
    val id: String,
    val interno: String,
    val line: String,
    val direction: String, // "ida" | "vuelta"
    val directionLabel: String,
    val lat: Double,
    val lng: Double,
    val speedKmh: Int,
    val ageSec: Int,
    val isLiveGcba: Boolean
)

data class PlaceResult(
    val name: String,
    val lat: Double,
    val lng: Double
)

object BondiCatalog {
    const val COLOR_IDA = 0xFF16A34A.toInt()
    const val COLOR_VUELTA = 0xFFDC2626.toInt()

    val lines: List<BusLine> = listOf(
        BusLine(
            id = "152",
            number = "152",
            name = "La Boca ↔ Olivos",
            corridor = "Montes de Oca · Alem · Santa Fe · Cabildo · Maipú",
            ramal = "Ramal A (x Santa Fe y Cabildo)",
            ida = RouteDirection(
                key = "ida",
                label = "Hacia Olivos",
                colorInt = COLOR_IDA,
                path = listOf(
                    LatLngPoint(-34.6345, -58.3632),
                    LatLngPoint(-34.6212, -58.3742),
                    LatLngPoint(-34.6032, -58.3704),
                    LatLngPoint(-34.5948, -58.3822),
                    LatLngPoint(-34.5956, -58.3935),
                    LatLngPoint(-34.5942, -58.4028),
                    LatLngPoint(-34.5882, -58.4112),
                    LatLngPoint(-34.5818, -58.4211),
                    LatLngPoint(-34.5715, -58.4352),
                    LatLngPoint(-34.5618, -58.4562),
                    LatLngPoint(-34.5420, -58.4765),
                    LatLngPoint(-34.5218, -58.4852),
                    LatLngPoint(-34.5105, -58.4885)
                ),
                stops = listOf(
                    BusStop("152-i-1", "Av. Almirante Brown y Brandsen (La Boca)", -34.6345, -58.3632),
                    BusStop("152-i-2", "Av. Leandro N. Alem y Corrientes", -34.6032, -58.3704),
                    BusStop("152-i-3", "Av. Santa Fe y Av. Callao", -34.5956, -58.3935),
                    BusStop("152-i-4", "Alto Palermo (Santa Fe y Cnel. Díaz)", -34.5882, -58.4112),
                    BusStop("152-i-5", "Plaza Italia (Palermo)", -34.5818, -58.4211),
                    BusStop("152-i-6", "Av. Cabildo y Juramento (Belgrano)", -34.5618, -58.4562),
                    BusStop("152-i-7", "Puente Saavedra", -34.5420, -58.4765),
                    BusStop("152-i-8", "Av. Maipú y Villate (Olivos)", -34.5105, -58.4885)
                )
            ),
            vuelta = RouteDirection(
                key = "vuelta",
                label = "Hacia La Boca",
                colorInt = COLOR_VUELTA,
                path = listOf(
                    LatLngPoint(-34.5108, -58.4892),
                    LatLngPoint(-34.5222, -58.4860),
                    LatLngPoint(-34.5426, -58.4773),
                    LatLngPoint(-34.5624, -58.4570),
                    LatLngPoint(-34.5722, -58.4360),
                    LatLngPoint(-34.5825, -58.4219),
                    LatLngPoint(-34.5889, -58.4120),
                    LatLngPoint(-34.5949, -58.4036),
                    LatLngPoint(-34.5963, -58.3942),
                    LatLngPoint(-34.5955, -58.3830),
                    LatLngPoint(-34.6038, -58.3712),
                    LatLngPoint(-34.6218, -58.3750),
                    LatLngPoint(-34.6350, -58.3638)
                ),
                stops = listOf(
                    BusStop("152-v-1", "Av. Maipú y Villate (Olivos - sur)", -34.5108, -58.4892),
                    BusStop("152-v-2", "Puente Saavedra (sentido Centro)", -34.5426, -58.4773),
                    BusStop("152-v-3", "Av. Cabildo y Juramento (sentido Centro)", -34.5624, -58.4570),
                    BusStop("152-v-4", "Plaza Italia (vereda sur)", -34.5825, -58.4219),
                    BusStop("152-v-5", "Alto Palermo (sentido Centro)", -34.5889, -58.4120),
                    BusStop("152-v-6", "Av. Santa Fe y Av. Callao (sentido Centro)", -34.5963, -58.3942),
                    BusStop("152-v-7", "Av. Alem y Corrientes (sur)", -34.6038, -58.3712),
                    BusStop("152-v-8", "La Boca (Brown y Brandsen)", -34.6350, -58.3638)
                )
            )
        ),
        BusLine(
            id = "60",
            number = "60",
            name = "Constitución ↔ San Isidro",
            corridor = "Entre Ríos · Callao · Las Heras · Cabildo · Maipú",
            ramal = "Ramal Bajo (x Maipú)",
            ida = RouteDirection(
                key = "ida",
                label = "Hacia San Isidro",
                colorInt = COLOR_IDA,
                path = listOf(
                    LatLngPoint(-34.6278, -58.3816),
                    LatLngPoint(-34.6095, -58.3922),
                    LatLngPoint(-34.5955, -58.3932),
                    LatLngPoint(-34.5842, -58.4018),
                    LatLngPoint(-34.5768, -58.4222),
                    LatLngPoint(-34.5618, -58.4562),
                    LatLngPoint(-34.5418, -58.4765),
                    LatLngPoint(-34.4990, -58.4962),
                    LatLngPoint(-34.4720, -58.5125)
                ),
                stops = listOf(
                    BusStop("60-i-1", "Estación Constitución", -34.6278, -58.3816),
                    BusStop("60-i-2", "Congreso (Entre Ríos y Rivadavia)", -34.6095, -58.3922),
                    BusStop("60-i-3", "Av. Callao y Av. Santa Fe", -34.5955, -58.3932),
                    BusStop("60-i-4", "Av. Las Heras y Pueyrredón", -34.5842, -58.4018),
                    BusStop("60-i-5", "Plaza Italia", -34.5768, -58.4222),
                    BusStop("60-i-6", "Av. Cabildo y Juramento", -34.5618, -58.4562),
                    BusStop("60-i-7", "Estación San Isidro", -34.4720, -58.5125)
                )
            ),
            vuelta = RouteDirection(
                key = "vuelta",
                label = "Hacia Constitución",
                colorInt = COLOR_VUELTA,
                path = listOf(
                    LatLngPoint(-34.4725, -58.5133),
                    LatLngPoint(-34.4995, -58.4970),
                    LatLngPoint(-34.5424, -58.4773),
                    LatLngPoint(-34.5625, -58.4570),
                    LatLngPoint(-34.5775, -58.4230),
                    LatLngPoint(-34.5850, -58.4026),
                    LatLngPoint(-34.5962, -58.3940),
                    LatLngPoint(-34.6102, -58.3930),
                    LatLngPoint(-34.6284, -58.3824)
                ),
                stops = listOf(
                    BusStop("60-v-1", "Estación San Isidro (sentido CABA)", -34.4725, -58.5133),
                    BusStop("60-v-2", "Av. Cabildo y Juramento (sur)", -34.5625, -58.4570),
                    BusStop("60-v-3", "Plaza Italia (sentido Centro)", -34.5775, -58.4230),
                    BusStop("60-v-4", "Av. Callao y Santa Fe (sur)", -34.5962, -58.3940),
                    BusStop("60-v-5", "Estación Constitución", -34.6284, -58.3824)
                )
            )
        ),
        BusLine(
            id = "39",
            number = "39",
            name = "Barracas ↔ Chacarita",
            corridor = "Montes de Oca · 9 de Julio · Santa Fe · Palermo · Lacroze",
            ramal = "Ramal 1 (x Santa Fe)",
            ida = RouteDirection(
                key = "ida",
                label = "Hacia Chacarita",
                colorInt = COLOR_IDA,
                path = listOf(
                    LatLngPoint(-34.6442, -58.3745),
                    LatLngPoint(-34.6275, -58.3812),
                    LatLngPoint(-34.6037, -58.3816),
                    LatLngPoint(-34.5955, -58.3935),
                    LatLngPoint(-34.5882, -58.4112),
                    LatLngPoint(-34.5842, -58.4315),
                    LatLngPoint(-34.5872, -58.4552)
                ),
                stops = listOf(
                    BusStop("39-i-1", "Barracas (Montes de Oca y Suárez)", -34.6442, -58.3745),
                    BusStop("39-i-2", "Obelisco (Metrobus 9 de Julio)", -34.6037, -58.3816),
                    BusStop("39-i-3", "Av. Santa Fe y Callao", -34.5955, -58.3935),
                    BusStop("39-i-4", "Alto Palermo", -34.5882, -58.4112),
                    BusStop("39-i-5", "Estación Federico Lacroze (Chacarita)", -34.5872, -58.4552)
                )
            ),
            vuelta = RouteDirection(
                key = "vuelta",
                label = "Hacia Barracas",
                colorInt = COLOR_VUELTA,
                path = listOf(
                    LatLngPoint(-34.5879, -58.4556),
                    LatLngPoint(-34.5850, -58.4322),
                    LatLngPoint(-34.5890, -58.4120),
                    LatLngPoint(-34.5963, -58.3942),
                    LatLngPoint(-34.6042, -58.3824),
                    LatLngPoint(-34.6282, -58.3820),
                    LatLngPoint(-34.6448, -58.3752)
                ),
                stops = listOf(
                    BusStop("39-v-1", "Estación Federico Lacroze (sur)", -34.5879, -58.4556),
                    BusStop("39-v-2", "Alto Palermo (sentido Centro)", -34.5890, -58.4120),
                    BusStop("39-v-3", "Av. Santa Fe y Callao (sur)", -34.5963, -58.3942),
                    BusStop("39-v-4", "Obelisco (sur)", -34.6042, -58.3824),
                    BusStop("39-v-5", "Barracas", -34.6448, -58.3752)
                )
            )
        ),
        BusLine(
            id = "132",
            number = "132",
            name = "Retiro ↔ Flores",
            corridor = "Retiro · Av. Rivadavia · Once · Caballito · Flores",
            ramal = "Único (x Rivadavia)",
            ida = RouteDirection(
                key = "ida",
                label = "Hacia Flores",
                colorInt = COLOR_IDA,
                path = listOf(
                    LatLngPoint(-34.5912, -58.3742),
                    LatLngPoint(-34.6038, -58.3818),
                    LatLngPoint(-34.6088, -58.3922),
                    LatLngPoint(-34.6098, -58.4065),
                    LatLngPoint(-34.6182, -58.4368),
                    LatLngPoint(-34.6288, -58.4632)
                ),
                stops = listOf(
                    BusStop("132-i-1", "Terminal Retiro", -34.5912, -58.3742),
                    BusStop("132-i-2", "Obelisco", -34.6038, -58.3818),
                    BusStop("132-i-3", "Plaza Miserere (Once)", -34.6098, -58.4065),
                    BusStop("132-i-4", "Acoyte y Rivadavia (Caballito)", -34.6182, -58.4368),
                    BusStop("132-i-5", "Plaza Flores", -34.6288, -58.4632)
                )
            ),
            vuelta = RouteDirection(
                key = "vuelta",
                label = "Hacia Retiro",
                colorInt = COLOR_VUELTA,
                path = listOf(
                    LatLngPoint(-34.6295, -58.4635),
                    LatLngPoint(-34.6190, -58.4372),
                    LatLngPoint(-34.6105, -58.4068),
                    LatLngPoint(-34.6095, -58.3925),
                    LatLngPoint(-34.6045, -58.3822),
                    LatLngPoint(-34.5918, -58.3750)
                ),
                stops = listOf(
                    BusStop("132-v-1", "Plaza Flores (sentido Centro)", -34.6295, -58.4635),
                    BusStop("132-v-2", "Acoyte y Rivadavia (sur)", -34.6190, -58.4372),
                    BusStop("132-v-3", "Plaza Miserere (Once)", -34.6105, -58.4068),
                    BusStop("132-v-4", "Terminal Retiro", -34.5918, -58.3750)
                )
            )
        )
    )

    val localPlaces: List<PlaceResult> = listOf(
        PlaceResult("Obelisco (9 de Julio y Corrientes)", -34.6037, -58.3816),
        PlaceResult("Plaza Italia (Palermo)", -34.5818, -58.4211),
        PlaceResult("Alto Palermo Shopping", -34.5882, -58.4112),
        PlaceResult("Av. Cabildo y Juramento (Belgrano)", -34.5618, -58.4562),
        PlaceResult("Puente Saavedra", -34.5420, -58.4765),
        PlaceResult("Olivos (Av. Maipú y Villate)", -34.5105, -58.4885),
        PlaceResult("San Isidro (Estación)", -34.4720, -58.5125),
        PlaceResult("Estación Retiro", -34.5912, -58.3742),
        PlaceResult("Estación Constitución", -34.6278, -58.3816),
        PlaceResult("Av. Santa Fe y Callao", -34.5956, -58.3935),
        PlaceResult("Acoyte y Rivadavia (Caballito)", -34.6182, -58.4368),
        PlaceResult("Plaza Flores", -34.6288, -58.4632),
        PlaceResult("Chacarita (Estación Lacroze)", -34.5872, -58.4552)
    )
}
