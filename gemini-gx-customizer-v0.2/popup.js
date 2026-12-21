(() => {
  const DEFAULTS = globalThis.GX_DEFAULT_SETTINGS;
  const PRESETS = globalThis.GX_PRESETS;
  const TEXTURES = globalThis.GX_TEXTURES;
  const SNIPPETS = globalThis.GX_SNIPPETS;

  let state = { ...DEFAULTS };
  let activeGeminiTabId = null;
  let pendingPatch = {};
  let persistTimer = null;
  let previewRaf = null;

  const $ = (id) => document.getElementById(id);

  function setStatus(msg) {
    const el = $("statusMsg");
    if (el) el.textContent = msg;
  }

  function applyPopupAccent(hex) {
    document.documentElement.style.setProperty("--accent", hex || "#fa1e4e");
  }

  function updateValueLabels() {
    $("val-gradAngle").textContent = `${state.gradAngle}°`;
    $("val-textureOpacity").textContent = `${Math.round(Number(state.textureOpacity) * 100)}%`;
    $("val-bgBlur").textContent = `${state.bgBlur}px`;
    $("val-bgOverlay").textContent = `${Math.round(Number(state.bgOverlay) * 100)}%`;
    $("val-bgVignette").textContent = `${Math.round(Number(state.bgVignette) * 100)}%`;
    $("val-bgBrightness").textContent = `${state.bgBrightness}%`;
    $("val-bgSaturation").textContent = `${state.bgSaturation}%`;
    $("val-panelOpacity").textContent = `${Math.round(Number(state.panelOpacity) * 100)}%`;
    $("val-panelBlur").textContent = `${state.panelBlur}px`;
    $("val-chatWidth").textContent = `${state.chatWidth}%`;
    $("val-fontSize").textContent = `${state.fontSize}px`;
    $("val-lineHeight").textContent = Number(state.lineHeight).toFixed(2).replace(/0$/, "");
  }

  function updateLivePreview() {
    const card = $("livePreview");
    const overlay = $("previewOverlay");
    const texEl = $("previewTexture");
    const vig = $("previewVignette");
    const badge = $("previewBadge");

    let label = "Fondo";
    card.style.backgroundImage = "none";
    card.style.backgroundColor = "#090a12";
    card.style.backgroundSize = "cover";

    if (state.bgType === "preset") {
      const p = PRESETS.find((x) => x.id === state.presetId) || PRESETS[0];
      card.style.background = p.gradientCss;
      label = p.name;
    } else if (state.bgType === "solid") {
      card.style.backgroundColor = state.solidColor || "#0a0b12";
      label = `Color ${state.solidColor}`;
    } else if (state.bgType === "gradient") {
      card.style.backgroundImage = `linear-gradient(${state.gradAngle}deg, ${state.gradColor1}, ${state.gradColor2})`;
      label = `Gradiente ${state.gradAngle}°`;
    } else if (state.bgType === "image-url") {
      if (state.imageUrl && /^https?:\/\//i.test(state.imageUrl.trim())) {
        card.style.backgroundImage = `url("${state.imageUrl.trim().replace(/["\\]/g, "\\$&")}")`;
        card.style.backgroundSize = state.bgFit === "center" ? "auto" : (state.bgFit || "cover");
      }
      label = "Imagen URL";
    } else if (state.bgType === "image-local") {
      if (state.imageData) {
        card.style.backgroundImage = `url("${state.imageData}")`;
        card.style.backgroundSize = state.bgFit === "center" ? "auto" : (state.bgFit || "cover");
      }
      label = state.imageMeta ? state.imageMeta : "Archivo local";
    }

    overlay.style.opacity = String(state.bgOverlay ?? 0.22);
    vig.style.opacity = String(state.bgVignette ?? 0.35);

    const tex = TEXTURES.find((t) => t.id === state.texture) || TEXTURES[0];
    if (tex.file && Number(state.textureOpacity) > 0) {
      texEl.style.backgroundImage = `url("${tex.file}")`;
      texEl.style.backgroundSize = tex.size || "auto";
      texEl.style.opacity = String(state.textureOpacity);
    } else {
      texEl.style.backgroundImage = "none";
      texEl.style.opacity = "0";
    }

    badge.textContent = label;
  }

  function updateBgVisibility() {
    document.querySelectorAll("#bgTypeGroup button").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.bg === state.bgType);
    });
    document.querySelectorAll(".bg-section").forEach((sec) => {
      const types = sec.dataset.for.split(" ");
      sec.classList.toggle("visible", types.includes(state.bgType));
    });
    document.querySelectorAll(".preset-card").forEach((card) => {
      card.classList.toggle("active", state.bgType === "preset" && card.dataset.presetId === state.presetId);
    });
  }

  function renderPresets() {
    const grid = $("presetGrid");
    grid.innerHTML = "";
    for (const p of PRESETS) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "preset-card";
      card.dataset.presetId = p.id;
      card.style.background = p.gradientCss;
      card.textContent = p.name;
      card.addEventListener("click", () => {
        saveImmediate({
          bgType: "preset",
          presetId: p.id,
          accentColor: p.accent,
          bgOverlay: p.overlay,
          bgVignette: p.vignette,
          texture: p.texture,
          textureOpacity: p.textureOpacity
        });
      });
      grid.appendChild(card);
    }
  }

  function renderSnippets() {
    const row = $("snippetRow");
    row.innerHTML = "";
    for (const sn of SNIPPETS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "snippet-chip";
      btn.textContent = `+ ${sn.label}`;
      btn.addEventListener("click", () => {
        const current = $("customCss").value || "";
        if (current.includes(sn.css)) {
          setStatus(`"${sn.label}" ya está añadido.`);
          return;
        }
        const nextCss = current.trim() ? `${current.trim()}\n\n${sn.css}` : sn.css;
        $("customCss").value = nextCss;
        saveImmediate({ customCss: nextCss });
        setStatus(`Snippet "${sn.label}" añadido.`);
      });
      row.appendChild(btn);
    }
  }

  function syncInputsFromState() {
    const boolIds = [
      "enabled", "glassMode", "floatingSidebar", "inputGlow",
      "bubbleTint", "customScrollbar", "forceDarkText",
      "zenHideFooter", "zenCompactHeader", "quickToggleBtn", "hotkeyEnabled"
    ];
    for (const id of boolIds) {
      const el = $(id);
      if (el) el.checked = Boolean(state[id]);
    }

    const valIds = [
      "solidColor", "gradColor1", "gradColor2", "gradAngle",
      "imageUrl", "bgFit", "texture", "textureOpacity",
      "bgBlur", "bgOverlay", "bgVignette", "bgBrightness", "bgSaturation",
      "particleMode", "particleDensity",
      "accentColor", "panelOpacity", "panelBlur",
      "chatWidth", "fontFamily", "fontSize", "lineHeight", "customCss"
    ];
    for (const id of valIds) {
      const el = $(id);
      if (el && el.value !== String(state[id] ?? "")) {
        el.value = state[id] ?? "";
      }
    }

    $("localImageStatus").textContent = state.imageData
      ? `Cargado: ${state.imageMeta || "imagen local lista"}.`
      : "Estáticas: optimizadas a 1920 px WebP. GIFs: animados hasta 2.8 MB.";

    applyPopupAccent(state.accentColor);
    updateValueLabels();
    updateBgVisibility();
    updateLivePreview();
  }

  function schedulePreview() {
    if (previewRaf) return;
    previewRaf = requestAnimationFrame(() => {
      previewRaf = null;
      if (activeGeminiTabId) {
        chrome.tabs.sendMessage(
          activeGeminiTabId,
          { type: "GX_PREVIEW_SETTINGS", payload: state },
          () => { void chrome.runtime.lastError; }
        );
      }
    });
  }

  function flushPendingStorage() {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    const keys = Object.keys(pendingPatch);
    if (!keys.length) return;
    const toWrite = pendingPatch;
    pendingPatch = {};
    chrome.storage.local.set(toWrite, () => {
      if (chrome.runtime.lastError) {
        setStatus("Error al guardar (revisa el tamaño del archivo).");
        return;
      }
      setStatus(activeGeminiTabId
        ? "Guardado y aplicado en tiempo real."
        : "Guardado (abre gemini.google.com para verlo).");
    });
  }

  // Para sliders: vista previa a 60 FPS + escritura a disco con debounce (220ms)
  function updateLive(patch) {
    state = { ...state, ...patch };
    Object.assign(pendingPatch, patch);
    applyPopupAccent(state.accentColor);
    updateValueLabels();
    updateBgVisibility();
    updateLivePreview();
    schedulePreview();

    if (persistTimer) clearTimeout(persistTimer);
    persistTimer = setTimeout(flushPendingStorage, 220);
  }

  // Para clics/toggles/presets: guardar de inmediato sin doble envío innecesario
  function saveImmediate(patch) {
    state = { ...state, ...patch };
    Object.assign(pendingPatch, patch);
    syncInputsFromState();
    flushPendingStorage();
  }

  function resizeStaticImage(file, maxDim = 1920, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer el archivo."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Formato de imagen no válido."));
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h);
            w = Math.round(w * ratio);
            h = Math.round(h * ratio);
          }
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          let out = canvas.toDataURL("image/webp", quality);
          if (!out.startsWith("data:image/webp")) {
            out = canvas.toDataURL("image/jpeg", quality);
          }
          if (out.length > 3_800_000) {
            out = canvas.toDataURL("image/jpeg", 0.7);
          }
          resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function readGifAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (file.size > 2.8 * 1024 * 1024) {
        reject(new Error("GIF demasiado grande (máx. 2.8 MB). Usa uno más ligero o URL."));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer el GIF."));
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
  }

  function sanitizeImportedSettings(raw) {
    const out = { ...DEFAULTS };
    if (typeof raw !== "object" || raw === null) return out;
    for (const [k, defVal] of Object.entries(DEFAULTS)) {
      if (!(k in raw)) continue;
      const val = raw[k];
      if (typeof defVal === "boolean" && typeof val === "boolean") out[k] = val;
      else if (typeof defVal === "number" && typeof val === "number" && Number.isFinite(val)) out[k] = val;
      else if (typeof defVal === "string" && typeof val === "string") out[k] = val;
    }
    return out;
  }

  function wireEvents() {
    // Tabs
    document.querySelectorAll(".gx-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        document.querySelectorAll(".gx-tab").forEach((t) => t.classList.remove("active"));
        document.querySelectorAll(".gx-panel").forEach((p) => p.classList.remove("active"));
        tab.classList.add("active");
        $(`tab-${tab.dataset.tab}`).classList.add("active");
      });
    });

    // Tipo de fondo
    document.querySelectorAll("#bgTypeGroup button").forEach((btn) => {
      btn.addEventListener("click", () => saveImmediate({ bgType: btn.dataset.bg }));
    });

    // Acentos rápidos
    document.querySelectorAll(".swatch").forEach((sw) => {
      sw.addEventListener("click", () => saveImmediate({ accentColor: sw.dataset.accent }));
    });

    // Checkboxes
    [
      "enabled", "glassMode", "floatingSidebar", "inputGlow",
      "bubbleTint", "customScrollbar", "forceDarkText",
      "zenHideFooter", "zenCompactHeader", "quickToggleBtn", "hotkeyEnabled"
    ].forEach((id) => {
      $(id).addEventListener("change", (e) => saveImmediate({ [id]: e.target.checked }));
    });

    // Sliders (RAF preview + debounced storage)
    [
      "gradAngle", "textureOpacity", "bgBlur", "bgOverlay", "bgVignette",
      "bgBrightness", "bgSaturation", "panelOpacity", "panelBlur",
      "chatWidth", "fontSize", "lineHeight"
    ].forEach((id) => {
      $(id).addEventListener("input", (e) => updateLive({ [id]: Number(e.target.value) }));
      $(id).addEventListener("change", flushPendingStorage);
    });

    // Colores continuos
    ["solidColor", "gradColor1", "gradColor2", "accentColor"].forEach((id) => {
      $(id).addEventListener("input", (e) => updateLive({ [id]: e.target.value }));
      $(id).addEventListener("change", flushPendingStorage);
    });

    // Selectores
    ["bgFit", "texture", "particleMode", "particleDensity", "fontFamily"].forEach((id) => {
      $(id).addEventListener("change", (e) => saveImmediate({ [id]: e.target.value }));
    });

    // URL y CSS personalizado con debounce
    let urlTimer = null;
    $("imageUrl").addEventListener("input", (e) => {
      clearTimeout(urlTimer);
      const val = e.target.value;
      urlTimer = setTimeout(() => updateLive({ imageUrl: val }), 260);
    });

    let cssTimer = null;
    $("customCss").addEventListener("input", (e) => {
      clearTimeout(cssTimer);
      const val = e.target.value;
      cssTimer = setTimeout(() => updateLive({ customCss: val }), 280);
    });

    // Subida de imagen local o GIF animado
    $("localImageInput").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      $("localImageStatus").textContent = "Procesando archivo…";
      try {
        const isGif = file.type === "image/gif" || /\.gif$/i.test(file.name);
        const dataUrl = isGif
          ? await readGifAsDataUrl(file)
          : await resizeStaticImage(file, 1920, 0.82);
        const kb = Math.round((dataUrl.length * 0.75) / 1024);
        const meta = `${file.name.slice(0, 20)} (${isGif ? "GIF · " : ""}${kb} KB)`;
        saveImmediate({ bgType: "image-local", imageData: dataUrl, imageMeta: meta });
      } catch (err) {
        $("localImageStatus").textContent = err.message || "Error al cargar el archivo.";
      }
      e.target.value = "";
    });

    $("clearLocalImage").addEventListener("click", () => {
      saveImmediate({ imageData: "", imageMeta: "", bgType: "preset" });
    });

    // Exportar / Importar / Restablecer
    $("exportBtn").addEventListener("click", () => {
      flushPendingStorage();
      const data = JSON.stringify(state, null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "gemini-gx-tema-v0.2.json";
      a.click();
      URL.revokeObjectURL(url);
      setStatus("Tema exportado en JSON.");
    });

    $("importInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const clean = sanitizeImportedSettings(parsed);
          saveImmediate(clean);
          setStatus("Tema importado y validado.");
        } catch {
          setStatus("Archivo JSON no válido.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    $("resetBtn").addEventListener("click", () => {
      if (persistTimer) clearTimeout(persistTimer);
      pendingPatch = {};
      state = { ...DEFAULTS };
      syncInputsFromState();
      chrome.storage.local.set({ ...DEFAULTS }, () => {
        setStatus("Valores de fábrica restaurados.");
      });
    });

    // Asegurar guardado si se cierra el popup en mitad de un arrastre
    window.addEventListener("pagehide", flushPendingStorage);
  }

  renderPresets();
  renderSnippets();
  wireEvents();

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (tab && tab.id && tab.url && tab.url.startsWith("https://gemini.google.com/")) {
      activeGeminiTabId = tab.id;
    } else {
      setStatus("Abre gemini.google.com para ver cambios en vivo.");
    }
  });

  chrome.storage.local.get(DEFAULTS, (stored) => {
    state = { ...DEFAULTS, ...stored };
    syncInputsFromState();
  });
})();
