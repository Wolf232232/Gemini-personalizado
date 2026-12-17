(() => {
  const DEFAULTS = globalThis.GX_DEFAULT_SETTINGS;
  const PRESETS = globalThis.GX_PRESETS;
  let state = { ...DEFAULTS };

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
    $("val-bgBlur").textContent = `${state.bgBlur}px`;
    $("val-bgOverlay").textContent = `${Math.round(Number(state.bgOverlay) * 100)}%`;
    $("val-bgBrightness").textContent = `${state.bgBrightness}%`;
    $("val-bgSaturation").textContent = `${state.bgSaturation}%`;
    $("val-panelOpacity").textContent = `${Math.round(Number(state.panelOpacity) * 100)}%`;
    $("val-panelBlur").textContent = `${state.panelBlur}px`;
    $("val-chatWidth").textContent = `${state.chatWidth}%`;
    $("val-fontSize").textContent = `${state.fontSize}px`;
    $("val-lineHeight").textContent = Number(state.lineHeight).toFixed(2).replace(/0$/, "");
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
        savePatch({
          bgType: "preset",
          presetId: p.id,
          accentColor: p.accent,
          bgOverlay: p.overlay
        });
      });
      grid.appendChild(card);
    }
  }

  function syncInputsFromState() {
    const boolIds = [
      "enabled", "particles", "glassMode", "floatingSidebar",
      "inputGlow", "bubbleTint", "customScrollbar",
      "zenHideFooter", "zenCompactHeader", "quickToggleBtn"
    ];
    for (const id of boolIds) {
      const el = $(id);
      if (el) el.checked = Boolean(state[id]);
    }

    const valIds = [
      "solidColor", "gradColor1", "gradColor2", "gradAngle",
      "imageUrl", "bgFit", "bgBlur", "bgOverlay",
      "bgBrightness", "bgSaturation", "accentColor",
      "panelOpacity", "panelBlur", "chatWidth", "fontFamily",
      "fontSize", "lineHeight", "customCss"
    ];
    for (const id of valIds) {
      const el = $(id);
      if (el) el.value = state[id] ?? "";
    }

    $("localImageStatus").textContent = state.imageData
      ? "Imagen guardada en local (lista para usar)."
      : "Se redimensiona automáticamente para ahorrar espacio.";

    applyPopupAccent(state.accentColor);
    updateValueLabels();
    updateBgVisibility();
  }

  function savePatch(patch) {
    state = { ...state, ...patch };
    syncInputsFromState();
    chrome.storage.local.set(patch, () => {
      if (chrome.runtime.lastError) {
        setStatus("Error al guardar (¿imagen muy grande?).");
        return;
      }
      setStatus("Guardado y aplicado en tiempo real.");
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs && tabs[0];
        if (tab && tab.id) {
          chrome.tabs.sendMessage(tab.id, { type: "GX_APPLY_SETTINGS", payload: state }, () => {
            void chrome.runtime.lastError;
          });
        }
      });
    });
  }

  function resizeImageToDataUrl(file, maxDim = 1920, quality = 0.84) {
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
          if (out.length > 4_000_000) {
            out = canvas.toDataURL("image/jpeg", 0.7);
          }
          resolve(out);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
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

    // Background type selector
    document.querySelectorAll("#bgTypeGroup button").forEach((btn) => {
      btn.addEventListener("click", () => savePatch({ bgType: btn.dataset.bg }));
    });

    // Accent swatches
    document.querySelectorAll(".swatch").forEach((sw) => {
      sw.addEventListener("click", () => savePatch({ accentColor: sw.dataset.accent }));
    });

    // Checkboxes
    [
      "enabled", "particles", "glassMode", "floatingSidebar",
      "inputGlow", "bubbleTint", "customScrollbar",
      "zenHideFooter", "zenCompactHeader", "quickToggleBtn"
    ].forEach((id) => {
      $(id).addEventListener("change", (e) => savePatch({ [id]: e.target.checked }));
    });

    // Sliders & numeric
    [
      "gradAngle", "bgBlur", "bgOverlay", "bgBrightness", "bgSaturation",
      "panelOpacity", "panelBlur", "chatWidth", "fontSize", "lineHeight"
    ].forEach((id) => {
      $(id).addEventListener("input", (e) => savePatch({ [id]: Number(e.target.value) }));
    });

    // Color pickers & selects
    ["solidColor", "gradColor1", "gradColor2", "accentColor", "bgFit", "fontFamily"].forEach((id) => {
      $(id).addEventListener("input", (e) => savePatch({ [id]: e.target.value }));
    });

    // Debounced URL and custom CSS
    let urlTimer = null;
    $("imageUrl").addEventListener("input", (e) => {
      clearTimeout(urlTimer);
      const val = e.target.value;
      urlTimer = setTimeout(() => savePatch({ imageUrl: val }), 250);
    });

    let cssTimer = null;
    $("customCss").addEventListener("input", (e) => {
      clearTimeout(cssTimer);
      const val = e.target.value;
      cssTimer = setTimeout(() => savePatch({ customCss: val }), 300);
    });

    // Local image upload
    $("localImageInput").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      $("localImageStatus").textContent = "Procesando imagen…";
      try {
        const dataUrl = await resizeImageToDataUrl(file, 1920, 0.82);
        savePatch({ bgType: "image-local", imageData: dataUrl });
        $("localImageStatus").textContent = `Imagen lista (${Math.round(dataUrl.length / 1024)} KB aprox.).`;
      } catch (err) {
        $("localImageStatus").textContent = err.message || "Error al cargar la imagen.";
      }
      e.target.value = "";
    });

    $("clearLocalImage").addEventListener("click", () => {
      savePatch({ imageData: "", bgType: "preset" });
    });

    // Export / Import / Reset
    $("exportBtn").addEventListener("click", () => {
      const data = JSON.stringify(state, null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "gemini-gx-tema.json";
      a.click();
      URL.revokeObjectURL(url);
      setStatus("Configuración exportada.");
    });

    $("importInput").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          if (typeof parsed !== "object" || parsed === null) throw new Error("JSON inválido");
          savePatch({ ...DEFAULTS, ...parsed });
          setStatus("Tema importado con éxito.");
        } catch {
          setStatus("Archivo JSON no válido.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    $("resetBtn").addEventListener("click", () => {
      chrome.storage.local.clear(() => {
        savePatch({ ...DEFAULTS });
        setStatus("Valores de fábrica restaurados.");
      });
    });
  }

  renderPresets();
  wireEvents();
  chrome.storage.local.get(DEFAULTS, (stored) => {
    state = { ...DEFAULTS, ...stored };
    syncInputsFromState();
  });
})();
