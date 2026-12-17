(() => {
  const DEFAULTS = globalThis.GX_DEFAULT_SETTINGS;
  const PRESETS = globalThis.GX_PRESETS;
  const FONTS = globalThis.GX_FONTS;

  let currentSettings = { ...DEFAULTS };
  let dynamicStyleEl = null;
  let customStyleEl = null;
  let bgLayerEl = null;
  let overlayEl = null;
  let particleCanvas = null;
  let fabBtn = null;
  let animFrameId = null;
  let particlesList = [];

  function hexToRgb(hex) {
    const clean = (hex || "#fa1e4e").replace("#", "").trim();
    const full = clean.length === 3
      ? clean.split("").map((c) => c + c).join("")
      : clean.padEnd(6, "0").slice(0, 6);
    const num = parseInt(full, 16);
    if (Number.isNaN(num)) return { r: 250, g: 30, b: 78 };
    return {
      r: (num >> 16) & 255,
      g: (num >> 8) & 255,
      b: num & 255
    };
  }

  function ensureElements() {
    if (!document.head && !document.documentElement) return false;

    const styleParent = document.head || document.documentElement;
    if (!dynamicStyleEl || !document.contains(dynamicStyleEl)) {
      dynamicStyleEl = document.getElementById("gx-gemini-dynamic-style");
      if (!dynamicStyleEl) {
        dynamicStyleEl = document.createElement("style");
        dynamicStyleEl.id = "gx-gemini-dynamic-style";
        styleParent.appendChild(dynamicStyleEl);
      }
    }
    if (!customStyleEl || !document.contains(customStyleEl)) {
      customStyleEl = document.getElementById("gx-gemini-user-css");
      if (!customStyleEl) {
        customStyleEl = document.createElement("style");
        customStyleEl.id = "gx-gemini-user-css";
        styleParent.appendChild(customStyleEl);
      }
    }

    if (!document.body) return true;

    if (!bgLayerEl || !document.body.contains(bgLayerEl)) {
      bgLayerEl = document.getElementById("gx-gemini-bg-layer") || document.createElement("div");
      bgLayerEl.id = "gx-gemini-bg-layer";
      if (!document.body.contains(bgLayerEl)) document.body.prepend(bgLayerEl);
    }

    if (!overlayEl || !document.body.contains(overlayEl)) {
      overlayEl = document.getElementById("gx-gemini-bg-overlay") || document.createElement("div");
      overlayEl.id = "gx-gemini-bg-overlay";
      if (!document.body.contains(overlayEl)) bgLayerEl.after(overlayEl);
    }

    if (!particleCanvas || !document.body.contains(particleCanvas)) {
      particleCanvas = document.getElementById("gx-gemini-particles") || document.createElement("canvas");
      particleCanvas.id = "gx-gemini-particles";
      if (!document.body.contains(particleCanvas)) overlayEl.after(particleCanvas);
    }

    if (!fabBtn || !document.body.contains(fabBtn)) {
      fabBtn = document.getElementById("gx-quick-fab");
      if (!fabBtn) {
        fabBtn = document.createElement("button");
        fabBtn.id = "gx-quick-fab";
        fabBtn.type = "button";
        fabBtn.title = "Gemini GX: Activar / desactivar tema rápido";
        fabBtn.setAttribute("aria-label", "Activar o desactivar tema Gemini GX");
        fabBtn.textContent = "✦";
        fabBtn.addEventListener("click", () => {
          const next = !currentSettings.enabled;
          currentSettings = { ...currentSettings, enabled: next };
          chrome.storage.local.set({ enabled: next });
          applySettings(currentSettings);
        });
        document.body.appendChild(fabBtn);
      }
    }
    return true;
  }

  function sanitizeUrl(url) {
    if (!url) return "";
    const trimmed = url.trim().replace(/[\r\n]/g, "");
    if (/^(https?:|data:image\/)/i.test(trimmed)) {
      return trimmed.replace(/["'()\\]/g, "\\$&");
    }
    return "";
  }

  function applyBackgroundStyle(s) {
    if (!bgLayerEl) return;
    bgLayerEl.style.background = "";
    bgLayerEl.style.backgroundImage = "none";
    bgLayerEl.style.backgroundColor = "#090a12";
    bgLayerEl.style.backgroundSize = "cover";
    bgLayerEl.style.backgroundPosition = "center center";
    bgLayerEl.style.backgroundRepeat = "no-repeat";

    if (s.bgType === "preset") {
      const preset = PRESETS.find((p) => p.id === s.presetId) || PRESETS[0];
      bgLayerEl.style.background = preset.gradientCss;
    } else if (s.bgType === "solid") {
      bgLayerEl.style.backgroundColor = s.solidColor || "#0a0b12";
    } else if (s.bgType === "gradient") {
      const angle = Number(s.gradAngle ?? 135);
      bgLayerEl.style.backgroundImage = `linear-gradient(${angle}deg, ${s.gradColor1 || "#1a0918"} 0%, ${s.gradColor2 || "#0a1026"} 100%)`;
    } else if (s.bgType === "image-url") {
      const safe = sanitizeUrl(s.imageUrl);
      if (safe) {
        bgLayerEl.style.backgroundImage = `url("${safe}")`;
        bgLayerEl.style.backgroundSize = s.bgFit === "center" ? "auto" : (s.bgFit || "cover");
      } else {
        bgLayerEl.style.background = PRESETS[0].gradientCss;
      }
    } else if (s.bgType === "image-local") {
      const safe = sanitizeUrl(s.imageData);
      if (safe) {
        bgLayerEl.style.backgroundImage = `url("${safe}")`;
        bgLayerEl.style.backgroundSize = s.bgFit === "center" ? "auto" : (s.bgFit || "cover");
      } else {
        bgLayerEl.style.background = PRESETS[0].gradientCss;
      }
    }

    bgLayerEl.style.filter = `blur(${Number(s.bgBlur || 0)}px) brightness(${Number(s.bgBrightness ?? 100)}%) saturate(${Number(s.bgSaturation ?? 110)}%)`;
  }

  function startParticles(accentHex) {
    if (!particleCanvas) return;
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }

    const ctx = particleCanvas.getContext("2d");
    const resize = () => {
      particleCanvas.width = window.innerWidth;
      particleCanvas.height = window.innerHeight;
    };
    resize();

    const { r, g, b } = hexToRgb(accentHex);
    const count = Math.min(55, Math.max(24, Math.floor(window.innerWidth / 28)));
    particlesList = Array.from({ length: count }, () => ({
      x: Math.random() * particleCanvas.width,
      y: Math.random() * particleCanvas.height,
      vx: (Math.random() - 0.5) * 0.32,
      vy: (Math.random() - 0.5) * 0.28 - 0.08,
      radius: Math.random() * 2 + 0.7,
      alpha: Math.random() * 0.45 + 0.15
    }));

    const draw = () => {
      if (!currentSettings.enabled || !currentSettings.particles) {
        ctx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
        animFrameId = null;
        return;
      }

      if (particleCanvas.width !== window.innerWidth || particleCanvas.height !== window.innerHeight) {
        resize();
      }

      ctx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
      for (const p of particlesList) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = particleCanvas.width + 10;
        if (p.x > particleCanvas.width + 10) p.x = -10;
        if (p.y < -10) p.y = particleCanvas.height + 10;
        if (p.y > particleCanvas.height + 10) p.y = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.alpha})`;
        ctx.fill();
      }
      animFrameId = requestAnimationFrame(draw);
    };
    animFrameId = requestAnimationFrame(draw);
  }

  function stopParticles() {
    if (animFrameId) {
      cancelAnimationFrame(animFrameId);
      animFrameId = null;
    }
    if (particleCanvas) {
      const ctx = particleCanvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, particleCanvas.width, particleCanvas.height);
    }
  }

  function applySettings(settings) {
    currentSettings = { ...DEFAULTS, ...settings };
    if (!ensureElements()) return;

    const html = document.documentElement;
    html.classList.toggle("gx-fab-visible", Boolean(currentSettings.quickToggleBtn));
    if (fabBtn) {
      fabBtn.classList.toggle("gx-fab-off", !currentSettings.enabled);
    }

    if (!currentSettings.enabled) {
      html.classList.remove("gx-custom-active", "gx-particles-on");
      dynamicStyleEl.textContent = "";
      customStyleEl.textContent = "";
      stopParticles();
      return;
    }

    html.classList.add("gx-custom-active");
    html.classList.toggle("gx-particles-on", Boolean(currentSettings.particles));

    const { r, g, b } = hexToRgb(currentSettings.accentColor);
    const accent = currentSettings.accentColor || "#fa1e4e";
    const panelAlpha = Math.max(0.08, Math.min(0.95, Number(currentSettings.panelOpacity ?? 0.58)));
    const panelBlur = Math.max(0, Math.min(28, Number(currentSettings.panelBlur ?? 14)));
    const chatWidth = Math.max(60, Math.min(100, Number(currentSettings.chatWidth ?? 82)));
    const fontSize = Math.max(13, Math.min(22, Number(currentSettings.fontSize ?? 15)));
    const lineHeight = Math.max(1.3, Math.min(2.0, Number(currentSettings.lineHeight ?? 1.6)));
    const fontStack = FONTS[currentSettings.fontFamily] || "";

    applyBackgroundStyle(currentSettings);

    if (overlayEl) {
      overlayEl.style.opacity = String(Math.max(0, Math.min(0.92, Number(currentSettings.bgOverlay ?? 0.35))));
    }

    const blurRule = currentSettings.glassMode && panelBlur > 0
      ? `backdrop-filter: blur(${panelBlur}px) saturate(130%) !important; -webkit-backdrop-filter: blur(${panelBlur}px) saturate(130%) !important;`
      : "";

    const sidebarStyle = currentSettings.glassMode
      ? `background: rgba(12, 13, 22, ${Math.min(0.94, panelAlpha + 0.08).toFixed(2)}) !important; ${blurRule}`
      : `background: rgba(12, 13, 22, ${Math.max(0.75, panelAlpha).toFixed(2)}) !important;`;

    const floatingSidebarCss = currentSettings.floatingSidebar
      ? `
        html.gx-custom-active bard-sidenav,
        html.gx-custom-active mat-sidenav {
          margin: 10px 0 10px 10px !important;
          height: calc(100% - 20px) !important;
          border-radius: 16px !important;
          border: 1px solid rgba(${r}, ${g}, ${b}, 0.25) !important;
          box-shadow: 0 10px 34px rgba(0, 0, 0, 0.42) !important;
          overflow: hidden !important;
        }
      `
      : "";

    const inputGlowCss = currentSettings.inputGlow
      ? `
        html.gx-custom-active input-area-v2:focus-within,
        html.gx-custom-active .input-area-container .input-area:focus-within {
          border-color: rgba(${r}, ${g}, ${b}, 0.85) !important;
          box-shadow: 0 0 0 1px rgba(${r}, ${g}, ${b}, 0.45), 0 0 22px rgba(${r}, ${g}, ${b}, 0.28) !important;
        }
      `
      : "";

    const bubbleCss = currentSettings.bubbleTint
      ? `
        html.gx-custom-active .user-query-bubble-with-background {
          background: rgba(${r}, ${g}, ${b}, ${Math.min(0.55, Math.max(0.16, panelAlpha * 0.42)).toFixed(2)}) !important;
          border: 1px solid rgba(${r}, ${g}, ${b}, 0.42) !important;
          ${blurRule}
        }
      `
      : currentSettings.glassMode
      ? `
        html.gx-custom-active .user-query-bubble-with-background {
          background: rgba(18, 20, 34, ${panelAlpha.toFixed(2)}) !important;
          border: 1px solid rgba(255, 255, 255, 0.1) !important;
          ${blurRule}
        }
      `
      : "";

    const scrollbarCss = currentSettings.customScrollbar
      ? `
        html.gx-custom-active ::-webkit-scrollbar {
          width: 8px !important;
          height: 8px !important;
        }
        html.gx-custom-active ::-webkit-scrollbar-track {
          background: rgba(8, 9, 15, 0.35) !important;
        }
        html.gx-custom-active ::-webkit-scrollbar-thumb {
          background: rgba(${r}, ${g}, ${b}, 0.62) !important;
          border-radius: 999px !important;
          border: 2px solid transparent !important;
          background-clip: padding-box !important;
        }
        html.gx-custom-active ::-webkit-scrollbar-thumb:hover {
          background: rgba(${r}, ${g}, ${b}, 0.92) !important;
        }
      `
      : "";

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

    const zenFooterCss = currentSettings.zenHideFooter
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

    const compactHeaderCss = currentSettings.zenCompactHeader
      ? `
        html.gx-custom-active header,
        html.gx-custom-active .top-bar-actions {
          backdrop-filter: blur(8px) !important;
          background: rgba(10, 11, 18, 0.35) !important;
          border-bottom: 1px solid rgba(${r}, ${g}, ${b}, 0.16) !important;
        }
      `
      : "";

    dynamicStyleEl.textContent = `
      :root {
        --gx-accent: ${accent};
        --gx-accent-alpha: rgba(${r}, ${g}, ${b}, 0.55);
      }

      html.gx-custom-active bard-sidenav,
      html.gx-custom-active mat-sidenav,
      html.gx-custom-active .side-nav-menu-container {
        ${sidebarStyle}
      }

      ${floatingSidebarCss}

      /* Caja de entrada principal sin doble borde */
      html.gx-custom-active input-area-v2,
      html.gx-custom-active .input-area-container .input-area {
        background: rgba(14, 16, 26, ${panelAlpha.toFixed(2)}) !important;
        border: 1px solid rgba(255, 255, 255, 0.14) !important;
        border-radius: 22px !important;
        ${blurRule}
        transition: border-color 0.2s ease, box-shadow 0.2s ease !important;
      }

      html.gx-custom-active input-area-v2 .text-input-field,
      html.gx-custom-active .input-area .text-input-field {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        backdrop-filter: none !important;
      }

      ${inputGlowCss}
      ${bubbleCss}

      html.gx-custom-active .conversation-container,
      html.gx-custom-active .input-area-container,
      html.gx-custom-active .bottom-container {
        max-width: ${chatWidth}% !important;
      }

      html.gx-custom-active .text-input-field {
        max-width: none !important;
      }

      html.gx-custom-active .table-block {
        max-width: 100% !important;
      }

      html.gx-custom-active user-query,
      html.gx-custom-active .user-query-container {
        max-width: 100% !important;
      }

      html.gx-custom-active .conversation-container model-response,
      html.gx-custom-active .conversation-container .markdown,
      html.gx-custom-active .conversation-container p,
      html.gx-custom-active .conversation-container li,
      html.gx-custom-active .user-query-bubble-with-background {
        font-size: ${fontSize}px !important;
        line-height: ${lineHeight} !important;
      }

      html.gx-custom-active model-response pre,
      html.gx-custom-active model-response .code-block {
        background: rgba(8, 9, 16, ${Math.min(0.95, panelAlpha + 0.18).toFixed(2)}) !important;
        border: 1px solid rgba(${r}, ${g}, ${b}, 0.24) !important;
        border-radius: 12px !important;
      }

      html.gx-custom-active .conversation-container a {
        color: ${accent} !important;
      }

      html.gx-custom-active ::selection {
        background: rgba(${r}, ${g}, ${b}, 0.42);
        color: #ffffff;
      }

      ${fontCss}
      ${scrollbarCss}
      ${zenFooterCss}
      ${compactHeaderCss}
    `;

    customStyleEl.textContent = currentSettings.customCss || "";

    if (currentSettings.particles) {
      startParticles(accent);
    } else {
      stopParticles();
    }
  }

  function init() {
    chrome.storage.local.get(DEFAULTS, (stored) => {
      applySettings({ ...DEFAULTS, ...stored });
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== "local") return;
      const next = { ...currentSettings };
      for (const [k, v] of Object.entries(changes)) {
        next[k] = v.newValue;
      }
      applySettings(next);
    });

    chrome.runtime.onMessage.addListener((msg) => {
      if (msg && msg.type === "GX_APPLY_SETTINGS" && msg.payload) {
        applySettings(msg.payload);
      }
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
