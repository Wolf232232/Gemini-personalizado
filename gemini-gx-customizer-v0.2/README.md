# Gemini GX Customizer v0.2.0 (para Opera GX)

Extensión Manifest V3 para personalizar Google Gemini (`https://gemini.google.com`) con estética Opera GX.

## Novedades y mejoras en v0.2
### Arreglo de bugs
- **Paquete plano (adiós carpeta doble):** `manifest.json` ahora está directamente en la raíz del `.zip`, evitando el error *«Falta el archivo de manifiesto o no se puede leer»* al descomprimir en Windows.
- **Validación segura de URLs y colores:** corregido el escape de URLs CSS (`new URL()` + escape seguro sin romper enlaces válidos) y validación de colores hexadecimales.
- **Sin colisiones con modales ni menús:** eliminados `position: relative; z-index: 1` de los contenedores internos de Gemini; las capas del fondo usan `z-index` negativos dentro de `body { isolation: isolate; }`.
- **Recorte de fondos nítidos eliminado:** el escalado automático solo se activa cuando el desenfoque (`bgBlur`) es mayor que `0 px`.
- **Lectura segura en modo claro:** opción **Forzar texto claro** para evitar texto negro ilegible sobre fondos oscuros.
- **Restablecimiento limpio:** restaurar valores de fábrica ya no envía `undefined` al content script.

### Texturas e iconos rehechos
- Iconos `16`, `48` y `128 px` redibujados con estrella cóncava real de 4 puntas (curvas Bézier), degradado neón limpio (sin banda gris) y máxima nitidez a `16 px`.
- **5 texturas PNG sin costuras** integradas en `textures/`: **Panal Hex**, **Rejilla GX**, **Puntos Cyber**, **Scanlines CRT** y **Grano Film** (anti-banding), superponibles sobre cualquier fondo con opacidad ajustable.

### Rendimiento optimizado
- **Vista previa a 60 FPS:** arrastrar sliders envía vistas previas con `requestAnimationFrame` y solo escribe a `chrome.storage.local` tras `220 ms` de pausa.
- **Variables CSS dinámicas:** mover deslizadores ya no reconstruye la hoja `<style>` completa ni reinicia las partículas.
- **Motor de partículas eficiente:** pausa automática en pestañas ocultas (`visibilitychange`), respeto por `prefers-reduced-motion`, `devicePixelRatio` limitado a `1.5` y cambios de color en caliente.

### Nuevas funciones
- **Vista previa en vivo** dentro de la pestaña **Fondo**.
- **2 nuevos presets:** `Synthwave` y `Deep Space` (8 temas en total).
- **Soporte de GIFs animados locales** (hasta `2.8 MB` sin perder animación).
- **Viñeta cinematográfica** ajustable (`0–85 %`).
- **3 modos de partículas** (`Flotantes`, `Constelación`, `Chispas`) + selector de **densidad** (`Ligera/Equilibrada/Intensa`).
- **Atajo de teclado `Alt + Shift + G`** para activar/desactivar el tema al instante con notificación discreta.
- **Snippets rápidos de CSS** en la pestaña **Extras** y validación estricta al importar JSON.

## Cómo instalarla en Opera GX
1. Descomprime `gemini-gx-customizer-v0.2.zip` (clic derecho → **Extraer todo…**) en una carpeta fija de tu equipo (por ejemplo, `C:\Extensiones\gemini-gx-customizer-v0.2`).
2. Abre Opera GX y ve a `opera://extensions`.
3. Activa **Modo de desarrollador** / **Modo de autor** arriba a la derecha.
4. Pulsa **Cargar descomprimida** y selecciona directamente esa carpeta (verás `manifest.json` justo dentro, sin subcarpetas extra).
5. Entra en `https://gemini.google.com` y pulsa el icono de **Gemini GX** (si ya tenías una versión anterior cargada, elimínala o pulsa el icono de recargar).
