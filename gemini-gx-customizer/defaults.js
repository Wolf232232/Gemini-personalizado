(() => {
  const GX_PRESETS = [
    {
      id: "gx-cyber",
      name: "GX Neon",
      mode: "gradient",
      color1: "#1a0918",
      color2: "#0a1026",
      angle: 135,
      accent: "#fa1e4e",
      overlay: 0.25,
      gradientCss: "radial-gradient(circle at 18% 18%, rgba(250, 30, 78, 0.34), transparent 46%), radial-gradient(circle at 82% 80%, rgba(124, 58, 237, 0.28), transparent 48%), linear-gradient(135deg, #090a12 0%, #160c1d 55%, #070b14 100%)"
    },
    {
      id: "gx-aurora",
      name: "Aurora",
      mode: "gradient",
      color1: "#061b21",
      color2: "#161036",
      angle: 145,
      accent: "#00e5ff",
      overlay: 0.2,
      gradientCss: "radial-gradient(circle at 20% 25%, rgba(0, 229, 255, 0.28), transparent 45%), radial-gradient(circle at 85% 30%, rgba(16, 185, 129, 0.22), transparent 45%), radial-gradient(circle at 50% 90%, rgba(139, 92, 246, 0.26), transparent 50%), linear-gradient(155deg, #050b12 0%, #0a1420 55%, #0d0920 100%)"
    },
    {
      id: "gx-vapor",
      name: "Vaporwave",
      mode: "gradient",
      color1: "#25092f",
      color2: "#0b1a3b",
      angle: 160,
      accent: "#ff4ecd",
      overlay: 0.22,
      gradientCss: "radial-gradient(circle at 75% 15%, rgba(255, 78, 205, 0.32), transparent 42%), radial-gradient(circle at 15% 85%, rgba(56, 189, 248, 0.28), transparent 45%), linear-gradient(160deg, #160621 0%, #240b36 48%, #0a1833 100%)"
    },
    {
      id: "gx-matrix",
      name: "Terminal GX",
      mode: "gradient",
      color1: "#03120b",
      color2: "#050908",
      angle: 180,
      accent: "#00ff88",
      overlay: 0.18,
      gradientCss: "radial-gradient(circle at 50% 0%, rgba(0, 255, 136, 0.18), transparent 48%), repeating-linear-gradient(0deg, rgba(0, 255, 136, 0.03) 0px, rgba(0, 255, 136, 0.03) 1px, transparent 1px, transparent 4px), linear-gradient(180deg, #04120c 0%, #050809 100%)"
    },
    {
      id: "gx-solar",
      name: "Crimson Sunset",
      mode: "gradient",
      color1: "#2a0e10",
      color2: "#0d0914",
      angle: 130,
      accent: "#ff7a18",
      overlay: 0.2,
      gradientCss: "radial-gradient(circle at 80% 20%, rgba(255, 122, 24, 0.30), transparent 44%), radial-gradient(circle at 20% 80%, rgba(225, 29, 72, 0.26), transparent 48%), linear-gradient(130deg, #14080a 0%, #240e17 50%, #0c0914 100%)"
    },
    {
      id: "gx-oled",
      name: "OLED Puro",
      mode: "solid",
      color1: "#000000",
      color2: "#000000",
      angle: 180,
      accent: "#fa1e4e",
      overlay: 0,
      gradientCss: "#000000"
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
    imageData: "",             // base64 JPEG/WebP resized locally
    bgFit: "cover",            // "cover" | "contain" | "center"
    bgBlur: 0,                 // px (0 - 30)
    bgOverlay: 0.35,           // darkness overlay (0 - 0.9)
    bgBrightness: 100,         // % (30 - 150)
    bgSaturation: 110,         // % (0 - 200)
    particles: false,          // subtle animated particles behind chat
    accentColor: "#fa1e4e",    // Opera GX red by default
    glassMode: true,           // translucent panels with blur
    panelOpacity: 0.58,        // 0.1 - 0.95
    panelBlur: 14,             // px (0 - 28)
    inputGlow: true,           // neon border glow on input area
    customScrollbar: true,     // styled thin scrollbar with accent
    floatingSidebar: true,     // rounded floating sidebar
    bubbleTint: true,          // tint user query bubble with accent
    chatWidth: 82,             // % (60 - 100)
    fontFamily: "default",     // "default" | "system" | "mono" | "serif" | "clean"
    fontSize: 15,              // px (13 - 22)
    lineHeight: 1.6,           // 1.3 - 2.0
    zenHideFooter: false,      // hide bottom disclaimer text
    zenCompactHeader: false,   // softer / compact top bar
    quickToggleBtn: true,      // small floating eye button to hide UI bg/panel tweaks quickly
    customCss: ""              // optional user CSS overrides
  };

  const GX_FONTS = {
    default: "",
    system: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
    clean: "'Segoe UI', 'Trebuchet MS', Arial, sans-serif",
    mono: "'JetBrains Mono', 'Cascadia Code', Consolas, 'Courier New', monospace",
    serif: "Georgia, 'Times New Roman', serif"
  };

  globalThis.GX_PRESETS = GX_PRESETS;
  globalThis.GX_DEFAULT_SETTINGS = GX_DEFAULT_SETTINGS;
  globalThis.GX_FONTS = GX_FONTS;
})();
