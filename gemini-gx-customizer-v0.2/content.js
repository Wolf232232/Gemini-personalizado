(() => {
  const DEFAULTS = globalThis.GX_DEFAULT_SETTINGS;
  const PRESETS = globalThis.GX_PRESETS;
  const TEXTURES = globalThis.GX_TEXTURES;
  const FONTS = globalThis.GX_FONTS;

  let currentSettings = { ...DEFAULTS };
  let dynamicStyleEl = null;
  let customStyleEl = null;
  let bgLayerEl = null;
  let overlayEl = null;
  let textureEl = null;
  let vignetteEl = null;
  let particleCanvas = null;
  let fabBtn = null;
  let toastEl = null;
  let toastTimer = null;

  let lastStructuralSig = "";
  let lastBgKey = "";
  let lastTextureKey = "";
  let lastCustomCss = null;

  // Estado persistente de partículas (no se reinicia al cambiar color)
  let animFrameId = null;
  let particlesList = [];
  let particleRgb = { r: 250, g: 30, b: 78 };
  let particleMode = "none";
  let particleDensity = "medium";
  let resizeTimer = null;
  let bodyObserver = null;
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  function isValidHex(hex) {
    return typeof hex === "string" && /^#[0-9a-fA-F]{3,8}$/.test(hex.trim());
  }

  function safeHex(hex, fallback) {
    return isValidHex(hex) ? hex.trim() : fallback;
  }

  function hexToRgb(hex) {
    const clean = safeHex(hex, "#fa1e4e").slice(1);
    const full = clean.length <= 4
      ? clean.slice(0, 3).split("").map((c) => c + c).join("")
      : clean.slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return { r: 250, g: 30, b: 78 };
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function sanitizeCssUrl(raw) {
    if (typeof raw !== "string") return "";
    const trimmed = raw.trim().replace(/[\r\n\0]/g, "");
    if (!trimmed) return "";

    if (/^data:image\/(png|jpeg|jpg|webp|gif|avif|svg\+xml);base64,/i.test(trimmed)) {
      return trimmed.replace(/["\\]/g, "\\$&");
    }

    try {
      const u = new URL(trimmed);
      if (u.protocol !== "https:" && u.protocol !== "http:") return "";
      return u.href.replace(/["\\]/g, "\\$&");
    } catch {
      return "";
    }
  }

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.classList.add("gx-toast-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (toastEl) toastEl.classList.remove("gx-toast-show");
    }, 1500);
  }

  function ensureElements() {
    const styleParent = document.head || document.documentElement;
    if (!styleParent) return false;

    if (!dynamicStyleEl || !document.contains(dynamicStyleEl)) {
      dynamicStyleEl = document.getElementById("gx-gemini-dynamic-style");
      if (!dynamicStyleEl) {
        dynamicStyleEl = document.createElement("style");
        dynamicStyleEl.id = "gx-gemini-dynamic-style";
        styleParent.appendChild(dynamicStyleEl);
      }
      lastStructuralSig = "";
    }

    if (!customStyleEl || !document.contains(customStyleEl)) {
      customStyleEl = document.getElementById("gx-gemini-user-css");
      if (!customStyleEl) {
        customStyleEl = document.createElement("style");
        customStyleEl.id = "gx-gemini-user-css";
        styleParent.appendChild(customStyleEl);
      }
      lastCustomCss = null;
    }

    if (!document.body) {
      if (!bodyObserver) {
        bodyObserver = new MutationObserver(() => {
          if (document.body) {
            bodyObserver.disconnect();
            bodyObserver = null;
            ensureElements();
            applySettings(currentSettings);
          }
        });
        bodyObserver.observe(document.documentElement, { childList: true });
      }
      return true;
    }

    const body = document.body;
    const ensureNode = (id, tag, insertFn) => {
      let el = document.getElementById(id);
      if (!el) {
        el = document.createElement(tag);
        el.id = id;
        insertFn(el);
      }
      return el;
    };

    bgLayerEl = ensureNode("gx-gemini-bg-layer", "div", (el) => body.prepend(el));
    overlayEl = ensureNode("gx-gemini-bg-overlay", "div", (el) => bgLayerEl.after(el));
    textureEl = ensureNode("gx-gemini-texture-layer", "div", (el) => overlayEl.after(el));
    vignetteEl = ensureNode("gx-gemini-vignette-layer", "div", (el) => textureEl.after(el));
    particleCanvas = ensureNode("gx-gemini-particles", "canvas", (el) => vignetteEl.after(el));

    fabBtn = document.getElementById("gx-quick-fab");
    if (!fabBtn) {
      fabBtn = document.createElement("button");
      fabBtn.id = "gx-quick-fab";
      fabBtn.type = "button";
      fabBtn.title = "Gemini GX: Activar / desactivar tema (Alt+Shift+G)";
      fabBtn.setAttribute("aria-label", "Activar o desactivar tema Gemini GX");
      fabBtn.textContent = "✦";
      fabBtn.addEventListener("click", () => toggleTheme());
      body.appendChild(fabBtn);
    }

    toastEl = document.getElementById("gx-toast");
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.id = "gx-toast";
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      body.appendChild(toastEl);
    }

    return true;
  }

  function toggleTheme() {
    const next = !currentSettings.enabled;
    currentSettings = { ...currentSettings, enabled: next };
    chrome.storage.local.set({ enabled: next });
    applySettings(currentSettings);
    showToast(next ? "Gemini GX: Activado" : "Gemini GX: Desactivado");
  }

  function updateBackgroundLayer(s) {
    if (!bgLayerEl) return;
    const fit = s.bgFit === "contain" || s.bgFit === "center" ? s.bgFit : "cover";
    const bgKey = [
      s.bgType, s.presetId, s.solidColor,
      s.gradColor1, s.gradColor2, s.gradAngle,
      s.imageUrl, s.imageData ? s.imageData.length + ":" + s.imageData.slice(-24) : "",
      fit
    ].join("|");

    if (bgKey === lastBgKey) return;
    lastBgKey = bgKey;

    bgLayerEl.style.background = "";
    bgLayerEl.style.backgroundImage = "none";
    bgLayerEl.style.backgroundColor = "#07080d";
    bgLayerEl.style.backgroundSize = "cover";
    bgLayerEl.style.backgroundPosition = "center center";
    bgLayerEl.style.backgroundRepeat = "no-repeat";

    if (s.bgType === "preset") {
      const preset = PRESETS.find((p) => p.id === s.presetId) || PRESETS[0];
      bgLayerEl.style.background = preset.gradientCss;
    } else if (s.bgType === "solid") {
      bgLayerEl.style.backgroundColor = safeHex(s.solidColor, "#0a0b12");
    } else if (s.bgType === "gradient") {
      const angle = clampNum(s.gradAngle, 0, 360, 135);
      const c1 = safeHex(s.gradColor1, "#1a0918");
      const c2 = safeHex(s.gradColor2, "#0a1026");
      bgLayerEl.style.backgroundImage = `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%)`;
    } else if (s.bgType === "image-url") {
      const safe = sanitizeCssUrl(s.imageUrl);
      if (safe) {
        bgLayerEl.style.backgroundImage = `url("${safe}")`;
        bgLayerEl.style.backgroundSize = fit === "center" ? "auto" : fit;
      } else {
        bgLayerEl.style.background = PRESETS[0].gradientCss;
      }
    } else if (s.bgType === "image-local") {
      const safe = sanitizeCssUrl(s.imageData);
      if (safe) {
        bgLayerEl.style.backgroundImage = `url("${safe}")`;
        bgLayerEl.style.backgroundSize = fit === "center" ? "auto" : fit;
      } else {
        bgLayerEl.style.background = PRESETS[0].gradientCss;
      }
    }
  }

  function updateTextureLayer(s) {
    const tex = TEXTURES.find((t) => t.id === s.texture) || TEXTURES[0];
    const hasTexture = Boolean(s.enabled && tex.file && Number(s.textureOpacity) > 0);
    document.documentElement.classList.toggle("gx-texture-on", hasTexture);

    if (!textureEl || !hasTexture) return;
    if (lastTextureKey === tex.id) return;
    lastTextureKey = tex.id;

    const url = chrome.runtime.getURL(tex.file);
    textureEl.style.backgroundImage = `url("${url}")`;
    textureEl.style.backgroundSize = tex.size || "auto";
  }

  function updateFastVars(s) {
    const rootStyle = document.documentElement.style;
    const accent = safeHex(s.accentColor, "#fa1e4e");
    const { r, g, b } = hexToRgb(accent);
    const panelAlpha = clampNum(s.panelOpacity, 0.08, 0.95, 0.56);
    const panelBlur = clampNum(s.panelBlur, 0, 28, 14);
    const bgBlur = clampNum(s.bgBlur, 0, 30, 0);
    const bgBrightness = clampNum(s.bgBrightness, 30, 150, 100);
    const bgSaturation = clampNum(s.bgSaturation, 0, 200, 112);
    const overlay = clampNum(s.bgOverlay, 0, 0.92, 0.22);
    const vignette = clampNum(s.bgVignette, 0, 0.85, 0.35);
    const texOpacity = clampNum(s.textureOpacity, 0, 0.85, 0.22);
    const chatWidth = clampNum(s.chatWidth, 60, 100, 82);
    const fontSize = clampNum(s.fontSize, 13, 22, 15);
    const lineHeight = clampNum(s.lineHeight, 1.3, 2.0, 1.6);

    const sidebarAlpha = Math.min(0.95, panelAlpha + (s.glassMode ? 0.08 : 0.22));
    const bubbleAlpha = s.bubbleTint
      ? Math.min(0.55, Math.max(0.16, panelAlpha * 0.44))
      : panelAlpha;
    const codeAlpha = Math.min(0.95, panelAlpha + 0.2);

    const filterParts = [];
    if (bgBlur > 0) filterParts.push(`blur(${bgBlur}px)`);
    if (bgBrightness !== 100) filterParts.push(`brightness(${bgBrightness}%)`);
    if (bgSaturation !== 100) filterParts.push(`saturate(${bgSaturation}%)`);

    rootStyle.setProperty("--gx-accent", accent);
    rootStyle.setProperty("--gx-r", String(r));
    rootStyle.setProperty("--gx-g", String(g));
    rootStyle.setProperty("--gx-b", String(b));
    rootStyle.setProperty("--gx-panel-alpha", panelAlpha.toFixed(2));
    rootStyle.setProperty("--gx-sidebar-alpha", sidebarAlpha.toFixed(2));
    rootStyle.setProperty("--gx-bubble-alpha", bubbleAlpha.toFixed(2));
    rootStyle.setProperty("--gx-code-alpha", codeAlpha.toFixed(2));
    rootStyle.setProperty("--gx-panel-blur", `${panelBlur}px`);
    rootStyle.setProperty("--gx-overlay-opacity", overlay.toFixed(2));
    rootStyle.setProperty("--gx-vignette-opacity", vignette.toFixed(2));
    rootStyle.setProperty("--gx-texture-opacity", texOpacity.toFixed(2));
    rootStyle.setProperty("--gx-bg-filter", filterParts.length ? filterParts.join(" ") : "none");
    // Solo escalar si hay blur para evitar bordes vacíos sin recortar fondos nítidos
    rootStyle.setProperty("--gx-bg-scale", bgBlur > 0 ? `scale(${(1 + Math.min(0.1, bgBlur * 0.004)).toFixed(3)})` : "scale(1)");
    rootStyle.setProperty("--gx-chat-width", `${chatWidth}%`);
    rootStyle.setProperty("--gx-font-size", `${fontSize}px`);
    rootStyle.setProperty("--gx-line-height", String(lineHeight));

    // Actualización de color en vivo sin reiniciar posiciones de partículas
    particleRgb = { r, g, b };
  }

  function updateStructuralCss(s) {
    if (!dynamicStyleEl) return;

    const sig = [
      s.enabled, s.glassMode, s.floatingSidebar, s.inputGlow,
      s.bubbleTint, s.customScrollbar, s.fontFamily,
      s.zenHideFooter, s.zenCompactHeader, s.forceDarkText
    ].join("|");

    if (sig === lastStructuralSig) return;
    lastStructuralSig = sig;

    if (!s.enabled) {
      dynamicStyleEl.textContent = "";
      return;
    }

    const blurRule = s.glassMode
      ? "backdrop-filter: blur(var(--gx-panel-blur)) saturate(130%) !important; -webkit-backdrop-filter: blur(var(--gx-panel-blur)) saturate(130%) !important;"
      : "";

    const floatingSidebarCss = s.floatingSidebar
      ? `
        html.gx-custom-active bard-sidenav,
        html.gx-custom-active mat-sidenav {
          margin: 10px 0 10px 10px !important;
          height: calc(100% - 20px) !important;
          border-radius: 16px !important;
          border: 1px solid rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.28) !important;
          box-shadow: 0 10px 32px rgba(0, 0, 0, 0.42) !important;
          overflow: hidden !important;
        }
      `
      : "";

    const inputGlowCss = s.inputGlow
      ? `
        html.gx-custom-active input-area-v2:focus-within,
        html.gx-custom-active .input-area-container .input-area:focus-within {
          border-color: rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.85) !important;
          box-shadow: 0 0 0 1px rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.45),
                      0 0 22px rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.28) !important;
        }
      `
      : "";

    const bubbleCss = s.bubbleTint
      ? `
        html.gx-custom-active .user-query-bubble-with-background {
          background: rgba(var(--gx-r), var(--gx-g), var(--gx-b), var(--gx-bubble-alpha)) !important;
          border: 1px solid rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.42) !important;
          ${blurRule}
        }
      `
      : s.glassMode
      ? `
        html.gx-custom-active .user-query-bubble-with-background {
          background: rgba(16, 18, 30, var(--gx-panel-alpha)) !important;
          border: 1px solid rgba(255, 255, 255, 0.11) !important;
          ${blurRule}
        }
      `
      : "";

    const scrollbarCss = s.customScrollbar
      ? `
        html.gx-custom-active ::-webkit-scrollbar {
          width: 8px !important;
          height: 8px !important;
        }
        html.gx-custom-active ::-webkit-scrollbar-track {
          background: rgba(8, 9, 15, 0.3) !important;
        }
        html.gx-custom-active ::-webkit-scrollbar-thumb {
          background: rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.62) !important;
          border-radius: 999px !important;
          border: 2px solid transparent !important;
          background-clip: padding-box !important;
        }
        html.gx-custom-active ::-webkit-scrollbar-thumb:hover {
          background: rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.94) !important;
        }
      `
      : "";

    const fontStack = FONTS[s.fontFamily] || "";
    const fontCss = fontStack
      ? `
        html.gx-custom-active .conversation-container,
        html.gx-custom-active model-response,
        html.gx-custom-active user-query,
        html.gx-custom-active .markdown,
        html.gx-custom-active .text-input-field,
        html.gx-custom-active input-area-v2 {
          font-family: ${fontStack} !important;
        }
      `
      : "";

    const zenFooterCss = s.zenHideFooter
      ? `
        html.gx-custom-active hall-disclaimer,
        html.gx-custom-active .hallucination-disclaimer,
        html.gx-custom-active [data-test-id="disclaimer-message"] {
          opacity: 0 !important;
          height: 0 !important;
          overflow: hidden !important;
          padding: 0 !important;
          margin: 0 !important;
          pointer-events: none !important;
        }
      `
      : "";

    const compactHeaderCss = s.zenCompactHeader
      ? `
        html.gx-custom-active header {
          backdrop-filter: blur(8px) !important;
          -webkit-backdrop-filter: blur(8px) !important;
          background: rgba(10, 11, 18, 0.36) !important;
          border-bottom: 1px solid rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.18) !important;
        }
      `
      : "";

    const forceDarkCss = s.forceDarkText
      ? `
        html.gx-custom-active.gx-force-dark .conversation-container,
        html.gx-custom-active.gx-force-dark .markdown p,
        html.gx-custom-active.gx-force-dark .markdown li,
        html.gx-custom-active.gx-force-dark .markdown h1,
        html.gx-custom-active.gx-force-dark .markdown h2,
        html.gx-custom-active.gx-force-dark .markdown h3,
        html.gx-custom-active.gx-force-dark .markdown h4,
        html.gx-custom-active.gx-force-dark .markdown td,
        html.gx-custom-active.gx-force-dark .markdown th,
        html.gx-custom-active.gx-force-dark .user-query-bubble-with-background,
        html.gx-custom-active.gx-force-dark input-area-v2 textarea,
        html.gx-custom-active.gx-force-dark input-area-v2 [contenteditable="true"] {
          color: #eef0f7 !important;
        }
      `
      : "";

    dynamicStyleEl.textContent = `
      html.gx-custom-active bard-sidenav,
      html.gx-custom-active mat-sidenav,
      html.gx-custom-active .side-nav-menu-container {
        background: rgba(12, 13, 22, var(--gx-sidebar-alpha)) !important;
        ${blurRule}
      }

      ${floatingSidebarCss}

      html.gx-custom-active input-area-v2,
      html.gx-custom-active .input-area-container .input-area {
        background: rgba(14, 16, 26, var(--gx-panel-alpha)) !important;
        border: 1px solid rgba(255, 255, 255, 0.14) !important;
        border-radius: 22px !important;
        ${blurRule}
        transition: border-color 0.18s ease, box-shadow 0.18s ease !important;
      }

      html.gx-custom-active input-area-v2 .text-input-field,
      html.gx-custom-active .input-area .text-input-field {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
        -webkit-backdrop-filter: none !important;
        max-width: none !important;
      }

      ${inputGlowCss}
      ${bubbleCss}

      html.gx-custom-active .conversation-container,
      html.gx-custom-active .input-area-container,
      html.gx-custom-active .bottom-container {
        max-width: var(--gx-chat-width) !important;
      }

      html.gx-custom-active .table-block,
      html.gx-custom-active user-query,
      html.gx-custom-active .user-query-container {
        max-width: 100% !important;
      }

      html.gx-custom-active .conversation-container model-response,
      html.gx-custom-active .conversation-container .markdown,
      html.gx-custom-active .conversation-container p,
      html.gx-custom-active .conversation-container li,
      html.gx-custom-active .user-query-bubble-with-background {
        font-size: var(--gx-font-size) !important;
        line-height: var(--gx-line-height) !important;
      }

      html.gx-custom-active model-response pre,
      html.gx-custom-active model-response .code-block {
        background: rgba(8, 9, 16, var(--gx-code-alpha)) !important;
        border: 1px solid rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.25) !important;
        border-radius: 12px !important;
      }

      html.gx-custom-active .conversation-container a {
        color: var(--gx-accent) !important;
      }

      html.gx-custom-active ::selection {
        background: rgba(var(--gx-r), var(--gx-g), var(--gx-b), 0.42);
        color: #ffffff;
      }

      ${fontCss}
      ${scrollbarCss}
      ${zenFooterCss}
      ${compactHeaderCss}
      ${forceDarkCss}
    `;
  }

  // -------------------------------------------------------------------------
  // Motor de partículas optimizado (pausa en pestaña oculta + DPR cap)
  // -------------------------------------------------------------------------
  function getParticleCount(density, mode, width) {
    const scale = density === "low" ? 0.55 : density === "high" ? 1.45 : 1.0;
    const base = mode === "constellation"
      ? Math.min(44, Math.max(20, Math.floor(width / 36)))
      : Math.min(54, Math.max(24, Math.floor(width / 28)));
    return Math.round(base * scale);
  }

  function resizeCanvas() {
    if (!particleCanvas) return;
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    const w = window.innerWidth;
    const h = window.innerHeight;
    particleCanvas.width = Math.round(w * dpr);
    particleCanvas.height = Math.round(h * dpr);
    const ctx = particleCanvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seedParticles() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const count = getParticleCount(particleDensity, particleMode, w);
    particlesList = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: particleMode === "sparks" ? (Math.random() - 0.5) * 0.42 : (Math.random() - 0.5) * 0.34,
      vy: particleMode === "sparks" ? -(Math.random() * 0.95 + 0.35) : (Math.random() - 0.5) * 0.28 - 0.06,
      r: particleMode === "sparks" ? Math.random() * 1.8 + 0.6 : Math.random() * 1.9 + 0.7,
      a: Math.random() * 0.42 + 0.16
    }));
  }

  function stopParticles() {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    if (particleCanvas) {
      const ctx = particleCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  function renderParticlesFrame() {
    if (
      !currentSettings.enabled ||
      particleMode === "none" ||
      document.hidden ||
      reducedMotionQuery.matches ||
      !particleCanvas
    ) {
      animFrameId = null;
      return;
    }

    const ctx = particleCanvas.getContext("2d");
    if (!ctx) {
      animFrameId = null;
      return;
    }

    const w = window.innerWidth;
    const h = window.innerHeight;
    const { r, g, b } = particleRgb;
    ctx.clearRect(0, 0, w, h);

    const n = particlesList.length;
    for (let i = 0; i < n; i++) {
      const p = particlesList[i];
      p.x += p.vx;
      p.y += p.vy;

      if (particleMode === "sparks") {
        if (p.y < -12) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -12) p.x = w + 10;
        if (p.x > w + 12) p.x = -10;
      } else {
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
      }
    }

    // Líneas de constelación con distancia al cuadrado (sin sqrt innecesario)
    if (particleMode === "constellation") {
      const maxDist = 118;
      const maxDistSq = maxDist * maxDist;
      ctx.lineWidth = 0.8;
      for (let i = 0; i < n; i++) {
        const a = particlesList[i];
        for (let j = i + 1; j < n; j++) {
          const c = particlesList[j];
          const dx = a.x - c.x;
          const dy = a.y - c.y;
          const dSq = dx * dx + dy * dy;
          if (dSq < maxDistSq) {
            const alpha = (1 - dSq / maxDistSq) * 0.24;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(c.x, c.y);
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
            ctx.stroke();
          }
        }
      }
    }

    for (let i = 0; i < n; i++) {
      const p = particlesList[i];
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.a})`;
      ctx.fill();
    }

    animFrameId = requestAnimationFrame(renderParticlesFrame);
  }

  function syncParticles(s) {
    const mode = s.particleMode || "none";
    const density = s.particleDensity || "medium";
    const active = Boolean(s.enabled && mode !== "none" && !reducedMotionQuery.matches);

    document.documentElement.classList.toggle("gx-particles-on", active);

    if (!active) {
      particleMode = "none";
      stopParticles();
      return;
    }

    const needReseed = mode !== particleMode || density !== particleDensity || particlesList.length === 0;
    particleMode = mode;
    particleDensity = density;

    if (needReseed) {
      resizeCanvas();
      seedParticles();
    }

    if (!document.hidden && !animFrameId) {
      animFrameId = requestAnimationFrame(renderParticlesFrame);
    }
  }

  function applySettings(nextSettings) {
    currentSettings = { ...DEFAULTS, ...nextSettings };
    if (!ensureElements()) return;

    const html = document.documentElement;
    html.classList.toggle("gx-fab-visible", Boolean(currentSettings.quickToggleBtn));
    html.classList.toggle("gx-force-dark", Boolean(currentSettings.enabled && currentSettings.forceDarkText));
    if (fabBtn) {
      fabBtn.classList.toggle("gx-fab-off", !currentSettings.enabled);
    }

    if (!currentSettings.enabled) {
      html.classList.remove("gx-custom-active", "gx-particles-on", "gx-texture-on", "gx-force-dark");
      updateStructuralCss(currentSettings);
      if (customStyleEl) customStyleEl.textContent = "";
      lastCustomCss = null;
      stopParticles();
      return;
    }

    html.classList.add("gx-custom-active");
    updateFastVars(currentSettings);
    updateBackgroundLayer(currentSettings);
    updateTextureLayer(currentSettings);
    updateStructuralCss(currentSettings);

    const userCss = typeof currentSettings.customCss === "string" ? currentSettings.customCss : "";
    if (customStyleEl && userCss !== lastCustomCss) {
      customStyleEl.textContent = userCss;
      lastCustomCss = userCss;
    }

    syncParticles(currentSettings);
  }

  function initListeners() {
    window.addEventListener("resize", () => {
      if (particleMode === "none" || !currentSettings.enabled) return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resizeCanvas();
        seedParticles();
      }, 150);
    }, { passive: true });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        if (animFrameId) {
          cancelAnimationFrame(animFrameId);
          animFrameId = null;
        }
      } else if (currentSettings.enabled && particleMode !== "none" && !animFrameId) {
        animFrameId = requestAnimationFrame(renderParticlesFrame);
      }
    });

    // Atajo de teclado Alt + Shift + G
    window.addEventListener("keydown", (e) => {
      if (!currentSettings.hotkeyEnabled) return;
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "g") {
        e.preventDefault();
        toggleTheme();
      }
    });

    // Compatibilidad con claves eliminadas o undefined al restablecer
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      const next = { ...currentSettings };
      for (const [k, v] of Object.entries(changes)) {
        if (k in DEFAULTS) {
          next[k] = v.newValue === undefined ? DEFAULTS[k] : v.newValue;
        }
      }
      applySettings(next);
    });

    // Vista previa instantánea mientras se arrastran controles (sin escribir a disco)
    chrome.runtime.onMessage.addListener((msg) => {
      if (!msg || !msg.payload) return;
      if (msg.type === "GX_PREVIEW_SETTINGS" || msg.type === "GX_APPLY_SETTINGS") {
        applySettings(msg.payload);
      }
    });
  }

  function init() {
    // Limpiar compatibilidad v0.1 si el usuario recargó sobre una pestaña abierta
    initListeners();
    chrome.storage.local.get(DEFAULTS, (stored) => {
      applySettings({ ...DEFAULTS, ...stored });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      ensureElements();
      applySettings(currentSettings);
    }, { once: true });
  }

  init();
})();
