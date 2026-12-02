# BondiRadar — Colectivos CABA & AMBA (Android-First)

App precisa y sencilla para ubicar colectivos de CABA y AMBA en tiempo real con recorridos **Ida (verde)** y **Vuelta (rojo)** con flechas direccionales.

## 1. Probar HOY en tu Android (PWA / Web App)
```bash
npm start
```
Abrí `http://localhost:3030` en tu PC o `http://<IP-DE-TU-PC>:3030` desde Chrome en tu Android (misma red Wi-Fi) y tocá **Menú → Instalar app / Agregar a pantalla principal**.

## 2. Compilar APK rápido con Capacitor (Opción A)
Requiere Android Studio / Android SDK instalado:
```bash
npm run cap:init
npm run cap:add-android
npm run cap:sync
npm run cap:open
```

## 3. App Android 100% Nativa — Kotlin + Jetpack Compose (Opción B)
La app nativa completa está en [`android-native/`](./android-native):
- Abrí la carpeta `android-native` en **Android Studio** (o compilá con Gradle).
- Usa **Jetpack Compose + Material 3 + osmdroid** (sin API key de Google Maps) y conexión directa a **API Transporte GCBA** + **USIG Normalizador**.

## 4. Conectar API Transporte GCBA
1. Solicitá tu `client_id` y `client_secret` en [API Transporte GCBA](https://buenosaires.gob.ar/jefatura-de-gabinete/movilidad/movilidad/api-transporte).
2. Pegalos en el ícono **⚙️** dentro de la app (tanto en la versión Web/Capacitor como en la app Android nativa) o en `.env`.

## 5. Bajar el APK ya compilado (sin instalar nada)
Cada push a `main` dispara el workflow [`Build BondiRadar Android APK`](../../actions). Cuando termina (unos 5 minutos):
1. Entrá a la pestaña **Actions** del repo y abrí la última ejecución.
2. Bajá el artifact **BondiRadar-Android-APK** (`app-debug.apk`).
3. Pasalo al celular e instalalo habilitando *Instalar apps de origen desconocido*.

También podés dispararlo a mano con **Run workflow** (`workflow_dispatch`).

## 6. Datos oficiales ya incluidos
`data/gtfs-lines.json` ya viene generado desde el GTFS oficial de BA Data: **1052 ramales** de CABA y AMBA con recorrido de ida y vuelta, paradas y cabeceras reales. El servidor lo carga solo al arrancar.

Para regenerarlo con una versión más nueva del GTFS:
```bash
npm run import:gtfs -- "C:\ruta\a\colectivos-gtfs.zip"
```
El importador lee los archivos en streaming, así que soporta el `stop_times.txt` de ~1,4 GB sin quedarse sin memoria.
