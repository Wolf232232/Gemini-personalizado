(() => {
  const GX_TEXTURES = [
    { id: "none", name: "Ninguna", file: "", size: "auto" },
    { id: "hex-mesh", name: "Panal Hex", file: "textures/hex-mesh.png", size: "96px 56px" },
    { id: "gx-grid", name: "Rejilla GX", file: "textures/gx-grid.png", size: "64px 64px" },
    { id: "cyber-dots", name: "Puntos", file: "textures/cyber-dots.png", size: "32px 32px" },
    { id: "scanlines", name: "Scanlines", file: "textures/scanlines.png", size: "4px 4px" },
    { id: "film-grain", name: "Grano Film", file: "textures/film-grain.png", size: "128px 128px" }
  ];

  const GX_PRESETS = [
    {
      id: "gx-cyber",
      name: "GX Neon",
      accent: "#fa1e4e",
      overlay: 0.22,
      vignette: 0.35,
      texture: "hex-mesh",
      textureOpacity: 0.22,
      gradientCss:
        "radial-gradient(circle at 16% 14%, rgba(250, 30, 78, 0.36), transparent 44%), " +
        "radial-gradient(circle at 86% 22%, rgba(168, 85, 247, 0.28), transparent 46%), " +
        "radial-gradient(circle at 75% 88%, rgba(0, 229, 255, 0.16), transparent 48%), " +
        "linear-gradient(145deg, #07080f 0%, #150a1c 52%, #070d18 100%)"
    },
    {
      id: "gx-aurora",
      name: "Aurora",
      accent: "#00e5ff",
      overlay: 0.18,
      vignette: 0.3,
      texture: "film-grain",
      textureOpacity: 0.25,
      gradientCss:
        "radial-gradient(circle at 18% 20%, rgba(0, 229, 255, 0.30), transparent 45%), " +
        "radial-gradient(circle at 82% 28%, rgba(16, 185, 129, 0.24), transparent 44%), " +
        "radial-gradient(circle at 46% 92%, rgba(139, 92, 246, 0.28), transparent 50%), " +
        "linear-gradient(155deg, #040a12 0%, #091421 55%, #0c0920 100%)"
    },
    {
      id: "gx-vapor",
      name: "Vaporwave",
      accent: "#ff4ecd",
      overlay: 0.2,
      vignette: 0.32,
      texture: "scanlines",
      textureOpacity: 0.22,
      gradientCss:
        "radial-gradient(circle at 76% 16%, rgba(255, 78, 205, 0.34), transparent 42%), " +
        "radial-gradient(circle at 16% 84%, rgba(56, 189, 248, 0.30), transparent 45%), " +
        "linear-gradient(160deg, #12061e 0%, #230b38 48%, #0a1834 100%)"
    },
    {
      id: "gx-matrix",
      name: "Terminal GX",
      accent: "#00ff88",
      overlay: 0.18,
      vignette: 0.4,
      texture: "gx-grid",
      textureOpacity: 0.24,
      gradientCss:
        "radial-gradient(circle at 50% 0%, rgba(0, 255, 136, 0.20), transparent 48%), " +
        "radial-gradient(circle at 85% 90%, rgba(16, 185, 129, 0.12), transparent 46%), " +
        "linear-gradient(180deg, #04120c 0%, #050a08 60%, #030607 100%)"
    },
    {
      id: "gx-solar",
      name: "Crimson Sun",
      accent: "#ff7a18",
      overlay: 0.2,
      vignette: 0.36,
      texture: "film-grain",
      textureOpacity: 0.24,
      gradientCss:
        "radial-gradient(circle at 82% 18%, rgba(255, 122, 24, 0.32), transparent 44%), " +
        "radial-gradient(circle at 18% 82%, rgba(225, 29, 72, 0.28), transparent 48%), " +
        "linear-gradient(135deg, #14080a 0%, #230d18 52%, #0b0814 100%)"
    },
    {
      id: "gx-synth",
      name: "Synthwave",
      accent: "#b026ff",
      overlay: 0.22,
      vignette: 0.38,
      texture: "gx-grid",
      textureOpacity: 0.32,
      gradientCss:
        "radial-gradient(ellipse at 50% 88%, rgba(250, 30, 78, 0.34), transparent 50%), " +
        "radial-gradient(circle at 50% 18%, rgba(139, 92, 246, 0.28), transparent 45%), " +
        "linear-gradient(180deg, #090617 0%, #19092e 55%, #0c0918 100%)"
    },
    {
      id: "gx-deepspace",
      name: "Deep Space",
      accent: "#38bdf8",
      overlay: 0.16,
      vignette: 0.42,
      texture: "cyber-dots",
      textureOpacity: 0.28,
      gradientCss:
        "radial-gradient(circle at 30% 24%, rgba(56, 189, 248, 0.20), transparent 46%), " +
        "radial-gradient(circle at 75% 70%, rgba(99, 102, 241, 0.22), transparent 46%), " +
        "linear-gradient(160deg, #03050c 0%, #070d1f 55%, #03040a 100%)"
    },
    {
      id: "gx-oled",
      name: "OLED Puro",
      accent: "#fa1e4e",
      overlay: 0,
      vignette: 0,
      texture: "none",
      textureOpacity: 0,
      gradientCss: "#000000"
    }
  ];

  const GX_SNIPPETS = [
    {
      id: "neon-code",
      label: "Código neón",
      css: "/* Bloques de código con acento GX */\nhtml.gx-custom-active model-response pre {\n  box-shadow: 0 0 18px rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.18) !important;\n}"
    },
    {
      id: "round-bubbles",
      label: "Burbujas suaves",
      css: "/* Esquinas más redondeadas */\nhtml.gx-custom-active .user-query-bubble-with-background {\n  border-radius: 24px !important;\n}"
    },
    {
      id: "hide-suggestions",
      label: "Sin chips inicio",
      css: "/* Ocultar sugerencias de inicio */\nhtml.gx-custom-active .zero-state-suggestions,\nhtml.gx-custom-active .suggestion-cards-container {\n  display: none !important;\n}"
    },
    {
      id: "soft-glow-headers",
      label: "Títulos GX",
      css: "/* Títulos con brillo sutil */\nhtml.gx-custom-active .markdown h1,\nhtml.gx-custom-active .markdown h2,\nhtml.gx-custom-active .markdown h3 {\n  color: var(--gx-accent) !important;\n}"
    }
  ];

  const GX_DEFAULT_SETTINGS = {
    enabled: true,
    bgType: "preset",          // "preset" | "solid" | "gradient" | "image-url" | "image-local"
    presetId: "gx-cyber",
    solidColor: "#0a0b12",
    gradColor1: "#1a0918",
    gradColor2: "#0a1026",
    gradAngle: 135,
    imageUrl: "",
    imageData: "",
    imageMeta: "",
    bgFit: "cover",            // "cover" | "contain" | "center"
    bgBlur: 0,                 // px (0 - 30)
    bgOverlay: 0.22,           // 0 - 0.9
    bgBrightness: 100,         // % (30 - 150)
    bgSaturation: 112,         // % (0 - 200)
    bgVignette: 0.35,          // 0 - 0.85
    texture: "hex-mesh",       // id from GX_TEXTURES
    textureOpacity: 0.22,      // 0 - 0.85
    particleMode: "none",      // "none" | "floating" | "constellation" | "sparks"
    particleDensity: "medium", // "low" | "medium" | "high"
    accentColor: "#fa1e4e",
    glassMode: true,
    panelOpacity: 0.56,        // 0.1 - 0.95
    panelBlur: 14,             // px (0 - 28)
    inputGlow: true,
    customScrollbar: true,
    floatingSidebar: true,
    bubbleTint: true,
    forceDarkText: true,
    chatWidth: 82,             // % (60 - 100)
    fontFamily: "default",
    fontSize: 15,              // px (13 - 22)
    lineHeight: 1.6,           // 1.3 - 2.0
    zenHideFooter: false,
    zenCompactHeader: false,
    quickToggleBtn: true,
    hotkeyEnabled: true,
    customCss: ""
  };

  const GX_FONTS = {
    default: "",
    system: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    clean: "'Segoe UI', 'Trebuchet MS', Arial, sans-serif",
    mono: "'JetBrains Mono', 'Cascadia Code', Consolas, 'Courier New', monospace",
    serif: "Georgia, 'Times New Roman', serif"
  };

  globalThis.GX_TEXTURES = GX_TEXTURES;
  globalThis.GX_PRESETS = GX_PRESETS;
  globalThis.GX_SNIPPETS = GX_SNIPPETS;
  globalThis.GX_DEFAULT_SETTINGS = GX_DEFAULT_SETTINGS;
  globalThis.GX_FONTS = GX_FONTS;
})();
