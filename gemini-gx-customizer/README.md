# Gemini GX Customizer (para Opera GX)

Extensión Manifest V3 para personalizar la aplicación web de Google Gemini (`https://gemini.google.com`) con estilo Opera GX.

## Qué incluye
- **Fondo personalizado**: 6 presets listos (`GX Neon`, `Aurora`, `Vaporwave`, `Terminal GX`, `Crimson Sunset`, `OLED Puro`), color sólido, gradiente personalizable, imagen por URL o imagen local subida desde tu PC (se redimensiona automáticamente para respetar el límite de ~10 MB de `chrome.storage.local`).
- **Ajustes visuales del fondo**: desenfoque, oscurecimiento (overlay), brillo, saturación, ajuste (`cover`, `contain`, `center`) y partículas flotantes animadas opcionales.
- **Estilo Opera GX**: selector de color de acento (por defecto `#fa1e4e`), efecto cristal translúcido (*glassmorphism*), opacidad y desenfoque de paneles, barra lateral flotante y redondeada, brillo neón en el cuadro de texto, burbujas de usuario teñidas y scrollbar estilizado.
- **Chat y productividad**: ancho panorámico (*widescreen* de 60% a 100%), selector de tipografía local/offline, tamaño de fuente, interlineado, modo Zen (ocultar aviso inferior), cabecera compacta y botón rápido flotante (✦).
- **Extras**: CSS personalizado adicional, exportar/importar tu tema en JSON y restablecer valores de fábrica.

## Cómo instalarla en Opera GX
1. Descomprime `gemini-gx-customizer.zip` en una carpeta fija de tu equipo (no la borres después de cargarla).
2. Abre Opera GX y escribe `opera://extensions` en la barra de direcciones (o pulsa `Ctrl + Mayús + E` / `Cmd + Mayús + E`).
3. Activa **Modo de desarrollador** en la esquina superior derecha.
4. Pulsa **Cargar descomprimida** (*Load unpacked*) y selecciona la carpeta `gemini-gx-customizer` que contiene directamente el archivo `manifest.json`.
5. Entra en `https://gemini.google.com` y haz clic en el icono de **Gemini GX** en la barra de herramientas (si no aparece, fíjalo desde el icono del puzle).

## Nota sobre actualizaciones de Gemini
Google puede cambiar clases internas de `gemini.google.com` en futuras actualizaciones. Si algún elemento deja de verse translúcido o quieres ajustar un detalle, puedes añadir reglas en la pestaña **Extras -> CSS personalizado adicional**.
