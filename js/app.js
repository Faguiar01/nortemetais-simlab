window.SimLab = window.SimLab || {};

(function () {
  let toastTimer = null;

  /* Injeta automaticamente opções extras de customização do Avatar no modal de Operador */
  function ensureAvatarCustomFields() {
    const uniformSel = document.getElementById("inpUniformColor");
    if (!uniformSel || document.getElementById("inpSkinTone")) return;
    const grid = uniformSel.closest(".form-grid");
    if (!grid) return;

    const skinDiv = document.createElement("div");
    skinDiv.className = "form-group";
    skinDiv.innerHTML = `
      <label for="inpSkinTone">Tom de Pele do Operador</label>
      <select id="inpSkinTone">
        <option value="#f1c7a6">Claro</option>
        <option value="#d8a47f">Pardo / Médio</option>
        <option value="#a46c47">Moreno</option>
        <option value="#633c24">Retinto / Escuro</option>
      </select>
    `;

    const hairDiv = document.createElement("div");
    hairDiv.className = "form-group";
    hairDiv.innerHTML = `
      <label for="inpHairStyle">Estilo de Cabelo</label>
      <select id="inpHairStyle">
        <option value="short">Curto Clássico</option>
        <option value="bun">Cabelo Preso / Coque (NR-12)</option>
        <option value="fade">Corte Baixo / Fade</option>
      </select>
    `;

    const vestDiv = document.createElement("div");
    vestDiv.className = "form-group";
    vestDiv.innerHTML = `
      <label for="inpVestStyle">Colete Refletivo de Segurança</label>
      <select id="inpVestStyle">
        <option value="auto">Automático (Ativa com EPIs NR-6)</option>
        <option value="yellow">Verde-Limão Alta Visibilidade</option>
        <option value="orange">Laranja Brigada / Logística</option>
        <option value="none">Somente Jaleco Industrial</option>
      </select>
    `;

    grid.appendChild(skinDiv);
    grid.appendChild(hairDiv);
    grid.appendChild(vestDiv);
  }

  function populateEncounters() {
    const sel = document.getElementById("encounterSelect");
    if (!sel) return;
    const state = window.SimLab.State.get();
    sel.innerHTML = "";

    window.SimLab.DATA.encounters.forEach((enc, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      const done = Boolean(state.completedEncounters[enc.id]);
      const locked = idx > state.unlockedUpTo;
      opt.textContent = `${done ? "✅ " : locked ? "🔒 " : "▶ "}${enc.title}`;
      opt.disabled = locked;
      if (idx === state.activeEncounterIdx) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function refreshHud() {
    const state = window.SimLab.State.get();
    populateEncounters();

    const opEl = document.getElementById("hudOperatorName");
    if (opEl) {
      opEl.textContent = `${state.operatorName} • ${state.squadName}`;
    }

    const secLabel = document.getElementById("hudSectorLabel");
    if (secLabel) {
      if (state.activeSector && window.SimLab.DATA.sectors[state.activeSector]) {
        secLabel.textContent = window.SimLab.DATA.sectors[state.activeSector].name.toUpperCase();
      } else {
        secLabel.textContent = "PÁTIO EXTERNO";
      }
    }

    document.getElementById("valOee").textContent = `${state.kpis.oee}%`;
    document.getElementById("barOee").style.width = `${state.kpis.oee}%`;

    document.getElementById("valSst").textContent = `${state.kpis.sst}%`;
    document.getElementById("barSst").style.width = `${state.kpis.sst}%`;

    document.getElementById("valFluxo").textContent = `${state.kpis.fluxo}%`;
    document.getElementById("barFluxo").style.width = `${state.kpis.fluxo}%`;

    const epiCount = window.SimLab.State.getEpiCount();
    const epiStrip = document.getElementById("hudEpiStrip");
    if (epiStrip) {
      epiStrip.innerHTML = `<span>EPIs NR-6 EQUIPADOS</span><strong>${epiCount}/5</strong>`;
    }

    const enc = window.SimLab.DATA.encounters[state.activeEncounterIdx];
    if (enc) {
      document.getElementById("hudMissionText").textContent = enc.objective;
      const targetSec = window.SimLab.DATA.sectors[enc.targetSector];
      if (targetSec) {
        document.getElementById("hudGpsTarget").textContent = `GPS: ${targetSec.name.toUpperCase()}`;
      }
    }
  }

  function renderWheel() {
    const state = window.SimLab.State.get();
    const grid = document.getElementById("wheelGrid");
    if (!grid) return;

    const epiCards = window.SimLab.DATA.epis
      .map((epi) => {
        const eq = state.equippedEpis[epi.id];
        return `
          <button class="wheel-item ${eq ? "equipped" : ""}" data-wheel-epi="${epi.id}">
            <div class="wheel-item-icon">${epi.icon}</div>
            <div class="wheel-item-title">${epi.name}</div>
            <div class="wheel-item-sub">${eq ? "✓ EQUIPADO • " : ""}${epi.norm}</div>
          </button>`;
      })
      .join("");

    const toolCards = window.SimLab.DATA.tools
      .map((tool) => {
        const active = state.activeTool === tool.id;
        return `
          <button class="wheel-item ${active ? "equipped" : ""}" data-wheel-tool="${tool.id}">
            <div class="wheel-item-icon">${tool.icon}</div>
            <div class="wheel-item-title">${tool.name}</div>
            <div class="wheel-item-sub">${active ? "★ FERRAMENTA ATIVA • " : ""}${tool.norm}</div>
          </button>`;
      })
      .join("");

    grid.innerHTML = epiCards + toolCards;

    grid.querySelectorAll("[data-wheel-epi]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-wheel-epi");
        state.equippedEpis[id] = !state.equippedEpis[id];
        window.SimLab.State.save();
        if (window.SimLab.State.getEpiCount() === 5) {
          window.SimLab.State.completeEncounter("enc01", "KIT NR-6 EQUIPADO COM SUCESSO");
        }
        renderWheel();
        refreshHud();
        if (state.activeSector) window.SimLab.Labs.renderSectorPanel();
      });
    });

    grid.querySelectorAll("[data-wheel-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTool = btn.getAttribute("data-wheel-tool");
        window.SimLab.State.save();
        renderWheel();
        refreshHud();
      });
    });
  }

  function openWheel() {
    renderWheel();
    document.getElementById("wheelOverlay").classList.remove("hidden");
  }

  function closeWheel() {
    document.getElementById("wheelOverlay").classList.add("hidden");
  }

  function openClipboard() {
    ensureAvatarCustomFields();
    const state = window.SimLab.State.get();
    document.getElementById("inpSquadName").value = state.squadName || "";
    document.getElementById("inpOperatorName").value = state.operatorName || "";
    document.getElementById("inpUniformColor").value = state.uniformColor || "#1e3a5f";
    document.getElementById("inpHelmetColor").value = state.helmetColor || "#f8fafc";
    document.getElementById("inpSkinTone").value = state.skinTone || "#d8a47f";
    document.getElementById("inpHairStyle").value = state.hairStyle || "short";
    document.getElementById("inpVestStyle").value = state.vestStyle || "auto";
    document.getElementById("inpFieldNotes").value = state.fieldNotes || "";

    const doneCount = Object.keys(state.completedEncounters).length;
    document.getElementById("clipboardSummary").innerHTML = `
      <strong>Resumo de Telemetria da Squad:</strong><br/>
      • Encontros Concluídos (Bloco 1): <strong>${doneCount}/5</strong><br/>
      • Indicadores Atuais: <strong>OEE ${state.kpis.oee}%</strong> | <strong>SST ${state.kpis.sst}%</strong> | <strong>Fluxo ${state.kpis.fluxo}%</strong><br/>
      • EPIs NR-6 Equipados: <strong>${window.SimLab.State.getEpiCount()}/5</strong>
    `;

    document.getElementById("clipboardModal").classList.remove("hidden");
  }

  function closeClipboard() {
    document.getElementById("clipboardModal").classList.add("hidden");
  }

  function openTeacher() {
    const state = window.SimLab.State.get();
    const doneList = window.SimLab.DATA.encounters
      .map((e) => `${state.completedEncounters[e.id] ? "✅" : "⏳"} ${e.title}`)
      .join("<br/>");

    document.getElementById("teacherStats").innerHTML = `
      <strong>Squad:</strong> ${state.squadName} (${state.operatorName})<br/>
      <strong>Telemetria:</strong> OEE ${state.kpis.oee}% • SST ${state.kpis.sst}% • Fluxo ${state.kpis.fluxo}%<br/><br/>
      <strong>Status dos Encontros (Bloco 1):</strong><br/>
      ${doneList}
    `;
    document.getElementById("teacherModal").classList.remove("hidden");
  }

  function closeTeacher() {
    document.getElementById("teacherModal").classList.add("hidden");
  }

  function showMissionToast(title, deltaText) {
    const toast = document.getElementById("missionToast");
    if (!toast) return;
    document.getElementById("missionToastTitle").textContent = title;
    document.getElementById("missionToastDelta").textContent = deltaText;
    toast.classList.remove("hidden");

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.add("hidden");
    }, 3600);
  }

  function startShiftClock() {
    const clockEl = document.getElementById("hudClock");
    if (!clockEl) return;
    const update = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      clockEl.textContent = `TURNO 01 • ${hh}:${mm}`;
    };
    update();
    setInterval(update, 15000);
  }

  function bindEvents() {
    document.getElementById("encounterSelect").addEventListener("change", (e) => {
      const idx = parseInt(e.target.value, 10);
      if (!Number.isNaN(idx)) {
        const state = window.SimLab.State.get();
        state.activeEncounterIdx = idx;
        window.SimLab.State.save();
        refreshHud();
      }
    });

    document.getElementById("btnOpenWheel").addEventListener("click", openWheel);
    document.getElementById("btnCloseWheel").addEventListener("click", closeWheel);
    document.getElementById("btnEquipAllEpi").addEventListener("click", () => {
      const state = window.SimLab.State.get();
      Object.keys(state.equippedEpis).forEach((k) => {
        state.equippedEpis[k] = true;
      });
      window.SimLab.State.save();
      window.SimLab.State.completeEncounter("enc01", "KIT NR-6 EQUIPADO COM SUCESSO");
      renderWheel();
      refreshHud();
      if (state.activeSector) window.SimLab.Labs.renderSectorPanel();
    });

    document.getElementById("btnOpenAvatar").addEventListener("click", openClipboard);
    document.getElementById("btnOpenClipboard").addEventListener("click", openClipboard);
    document.getElementById("btnCloseClipboard").addEventListener("click", closeClipboard);
    document.getElementById("btnSaveClipboard").addEventListener("click", () => {
      const state = window.SimLab.State.get();
      state.squadName = document.getElementById("inpSquadName").value.trim() || "Squad Alpha";
      state.operatorName = document.getElementById("inpOperatorName").value.trim() || "OP-01";
      state.uniformColor = document.getElementById("inpUniformColor").value;
      state.helmetColor = document.getElementById("inpHelmetColor").value;
      const skinEl = document.getElementById("inpSkinTone");
      const hairEl = document.getElementById("inpHairStyle");
      const vestEl = document.getElementById("inpVestStyle");
      if (skinEl) state.skinTone = skinEl.value;
      if (hairEl) state.hairStyle = hairEl.value;
      if (vestEl) state.vestStyle = vestEl.value;
      state.fieldNotes = document.getElementById("inpFieldNotes").value;
      window.SimLab.State.save();
      closeClipboard();
      refreshHud();
    });

    document.getElementById("btnSaveJson").addEventListener("click", () => {
      window.SimLab.State.exportJsonFile();
    });

    document.getElementById("btnLoadJson").addEventListener("click", () => {
      document.getElementById("fileLoadJson").click();
    });

    document.getElementById("fileLoadJson").addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      window.SimLab.State.importJsonFile(file, (ok) => {
        if (ok) {
          window.SimLab.Labs.closeSector();
          refreshHud();
        }
      });
      e.target.value = "";
    });

    document.getElementById("btnExportCsv").addEventListener("click", () => {
      window.SimLab.State.exportCsvFile();
    });

    document.getElementById("btnOpenTeacher").addEventListener("click", openTeacher);
    document.getElementById("btnCloseTeacher").addEventListener("click", closeTeacher);

    document.getElementById("btnUnlockAll").addEventListener("click", () => {
      const state = window.SimLab.State.get();
      state.unlockedUpTo = window.SimLab.DATA.encounters.length - 1;
      window.SimLab.State.save();
      refreshHud();
      openTeacher();
    });

    document.getElementById("btnResetShift").addEventListener("click", () => {
      if (confirm("Reiniciar todo o progresso do turno atual neste navegador?")) {
        window.SimLab.State.resetAll();
        window.SimLab.Labs.closeSector();
        closeTeacher();
        refreshHud();
      }
    });

    document.getElementById("btnExitSector").addEventListener("click", () => {
      window.SimLab.ParkEngine.exitSector();
    });

    document.getElementById("actionPrompt").addEventListener("click", () => {
      window.SimLab.ParkEngine.triggerPrimaryAction();
    });

    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;

      if (e.key === "Tab") {
        e.preventDefault();
        const wheel = document.getElementById("wheelOverlay");
        if (wheel.classList.contains("hidden")) openWheel();
        else closeWheel();
        return;
      }

      if (e.key.toLowerCase() === "p") {
        e.preventDefault();
        const clip = document.getElementById("clipboardModal");
        if (clip.classList.contains("hidden")) openClipboard();
        else closeClipboard();
        return;
      }

      if (e.key === "Escape") {
        closeWheel();
        closeClipboard();
        closeTeacher();
        const state = window.SimLab.State.get();
        if (state.activeSector) {
          window.SimLab.ParkEngine.exitSector();
        }
        return;
      }

      if (e.key.toLowerCase() === "e" || e.key === "Enter") {
        if (window.SimLab.ParkEngine.hasActionAvailable()) {
          e.preventDefault();
          window.SimLab.ParkEngine.triggerPrimaryAction();
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    ensureAvatarCustomFields();
    window.SimLab.State.preloadAssets(() => {
      refreshHud();
    });
    window.SimLab.ParkEngine.init();
    bindEvents();
    startShiftClock();
    refreshHud();

    const state = window.SimLab.State.get();
    if (state.activeSector) {
      window.SimLab.Labs.openSector(state.activeSector);
    }
  });

  window.SimLab.App = {
    refreshHud,
    renderWheel,
    showMissionToast
  };
})();