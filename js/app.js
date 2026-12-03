window.SimLab = window.SimLab || {};

(function () {
  let toastTimer = null;

  /* Adiciona mini-retrato do Avatar no HUD superior esquerdo */
  function ensureHudPortrait() {
    const brandCard = document.querySelector(".brand-card");
    if (!brandCard || document.getElementById("hudPortraitCanvas")) return;

    const c = document.createElement("canvas");
    c.id = "hudPortraitCanvas";
    c.width = 96;
    c.height = 112;
    c.title = "Clique para customizar seu Avatar";
    c.style.cssText =
      "width:48px;height:56px;border-radius:4px;border:1px solid rgba(34,211,238,0.55);cursor:pointer;flex-shrink:0;background:#0f172a;";
    c.addEventListener("click", openClipboard);
    brandCard.insertBefore(c, brandCard.firstChild);
  }

  /* Monta o Estúdio de Criação de Avatar + Prancheta dentro do modal */
  function ensureAvatarStudioUI() {
    const modalBody = document.querySelector("#clipboardModal .modal-body");
    if (!modalBody || document.getElementById("avatarStudioCard")) return;

    const oldGrid = modalBody.querySelector(".form-grid");
    if (oldGrid) oldGrid.remove();

    const studio = document.createElement("div");
    studio.id = "avatarStudioCard";
    studio.style.cssText =
      "display:grid;grid-template-columns:190px 1fr;gap:14px;background:rgba(15,23,42,0.75);border:1px solid rgba(148,163,184,0.22);border-radius:6px;padding:12px;";

    studio.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;gap:8px;">
        <canvas id="studioPortraitCanvas" width="240" height="280" style="width:176px;height:205px;border-radius:6px;border:2px solid #22d3ee;box-shadow:0 8px 24px rgba(0,0,0,0.55);"></canvas>
        <button type="button" id="btnRandomAvatar" class="hud-btn" style="width:100%;">🎲 Aleatório</button>
      </div>
      <div class="form-grid" style="align-content:start;">
        <div class="form-group">
          <label for="inpSquadName">Nome da Squad / Equipe</label>
          <input id="inpSquadName" type="text" placeholder="Ex.: Squad Alpha - Turno A" />
        </div>
        <div class="form-group">
          <label for="inpOperatorName">Nome / Matrícula</label>
          <input id="inpOperatorName" type="text" placeholder="Ex.: Ana C. (SENAI-04)" />
        </div>
        <div class="form-group">
          <label for="inpAvGender">Sexo / Biotipo</label>
          <select id="inpAvGender">
            <option value="female">Feminino</option>
            <option value="male">Masculino</option>
          </select>
        </div>
        <div class="form-group">
          <label for="inpAvSkin">Tom de Pele</label>
          <select id="inpAvSkin">
            <option value="#f3c6a5">Claro</option>
            <option value="#dca37c">Médio / Pardo</option>
            <option value="#b97a52">Moreno</option>
            <option value="#8d5534">Retinto Médio</option>
            <option value="#5c351e">Retinto Escuro</option>
          </select>
        </div>
        <div class="form-group">
          <label for="inpAvHairStyle">Estilo de Cabelo</label>
          <select id="inpAvHairStyle">
            <option value="wavy">Longo Ondulado</option>
            <option value="bun">Coque Preso (NR-12)</option>
            <option value="short">Curto Clássico</option>
            <option value="curly">Cacheado Volumoso</option>
            <option value="fade">Corte Baixo / Fade</option>
          </select>
        </div>
        <div class="form-group">
          <label for="inpAvHairColor">Cor do Cabelo</label>
          <select id="inpAvHairColor">
            <option value="#1b1918">Preto Natural</option>
            <option value="#4a2e1b">Castanho Escuro</option>
            <option value="#b78738">Loiro Dourado</option>
            <option value="#8f341e">Ruivo Acobreado</option>
            <option value="#64748b">Grisalho</option>
          </select>
        </div>
        <div class="form-group">
          <label for="inpAvOutfit">Vestimenta / Uniforme</label>
          <select id="inpAvOutfit">
            <option value="harness">Camiseta + Suspensório Técnico</option>
            <option value="coat">Jaleco Industrial</option>
            <option value="polo">Camisa Polo Operacional</option>
            <option value="overall">Macacão de Oficina</option>
          </select>
        </div>
        <div class="form-group">
          <label for="inpAvUniformColor">Cor da Roupa</label>
          <select id="inpAvUniformColor">
            <option value="#94a3b8">Cinza Técnico</option>
            <option value="#1e3a5f">Azul Marinho SENAI</option>
            <option value="#374151">Grafite Manutenção</option>
            <option value="#14532d">Verde Qualidade / SST</option>
            <option value="#7c2d12">Terracota Fundição</option>
          </select>
        </div>
        <div class="form-group">
          <label for="inpAvHelmetColor">Capacete (Função)</label>
          <select id="inpAvHelmetColor">
            <option value="#f97316">Laranja — Produção / Logística</option>
            <option value="#f8fafc">Branco — Engenharia / Liderança</option>
            <option value="#eab308">Amarelo — Operação</option>
            <option value="#38bdf8">Azul — Manutenção</option>
            <option value="#22c55e">Verde — Segurança / SST</option>
          </select>
        </div>
        <div class="form-group">
          <label>Acessórios</label>
          <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:4px;font-size:12px;">
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="chkAvWatch" /> Relógio</label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="chkAvBelt" /> Cinto Ferram.</label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="chkAvBadge" /> Crachá</label>
            <label style="display:flex;align-items:center;gap:4px;cursor:pointer;"><input type="checkbox" id="chkAvVest" /> Colete</label>
          </div>
        </div>
      </div>
    `;

    modalBody.insertBefore(studio, modalBody.firstChild);

    /* Pré-visualização ao vivo a cada mudança */
    const syncPreviewFromInputs = () => {
      const st = window.SimLab.State.get();
      st.avatar.gender = document.getElementById("inpAvGender").value;
      st.avatar.skinTone = document.getElementById("inpAvSkin").value;
      st.avatar.hairStyle = document.getElementById("inpAvHairStyle").value;
      st.avatar.hairColor = document.getElementById("inpAvHairColor").value;
      st.avatar.outfitStyle = document.getElementById("inpAvOutfit").value;
      st.avatar.uniformColor = document.getElementById("inpAvUniformColor").value;
      st.avatar.helmetColor = document.getElementById("inpAvHelmetColor").value;
      st.avatar.watch = document.getElementById("chkAvWatch").checked;
      st.avatar.toolBelt = document.getElementById("chkAvBelt").checked;
      st.avatar.badge = document.getElementById("chkAvBadge").checked;
      st.avatar.vest = document.getElementById("chkAvVest").checked;
      window.SimLab.State.save();
      refreshPortraits();
    };

    [
      "inpAvGender",
      "inpAvSkin",
      "inpAvHairStyle",
      "inpAvHairColor",
      "inpAvOutfit",
      "inpAvUniformColor",
      "inpAvHelmetColor",
      "chkAvWatch",
      "chkAvBelt",
      "chkAvBadge",
      "chkAvVest"
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", syncPreviewFromInputs);
    });

    document.getElementById("btnRandomAvatar").addEventListener("click", () => {
      const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
      document.getElementById("inpAvGender").value = pick(["female", "male"]);
      document.getElementById("inpAvSkin").value = pick(["#f3c6a5", "#dca37c", "#b97a52", "#8d5534", "#5c351e"]);
      document.getElementById("inpAvHairStyle").value = pick(["wavy", "bun", "short", "curly", "fade"]);
      document.getElementById("inpAvHairColor").value = pick(["#1b1918", "#4a2e1b", "#b78738", "#8f341e"]);
      document.getElementById("inpAvOutfit").value = pick(["harness", "coat", "polo", "overall"]);
      document.getElementById("inpAvUniformColor").value = pick(["#94a3b8", "#1e3a5f", "#374151", "#14532d", "#7c2d12"]);
      document.getElementById("inpAvHelmetColor").value = pick(["#f97316", "#f8fafc", "#eab308", "#38bdf8", "#22c55e"]);
      syncPreviewFromInputs();
    });
  }

  function refreshPortraits() {
    const st = window.SimLab.State.get();
    if (!window.SimLab.AvatarRenderer) return;
    window.SimLab.AvatarRenderer.drawPortrait(document.getElementById("hudPortraitCanvas"), st);
    window.SimLab.AvatarRenderer.drawPortrait(document.getElementById("studioPortraitCanvas"), st);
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
    ensureHudPortrait();
    const state = window.SimLab.State.get();
    populateEncounters();
    refreshPortraits();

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
    ensureAvatarStudioUI();
    const state = window.SimLab.State.get();
    const av = state.avatar;

    document.getElementById("inpSquadName").value = state.squadName || "";
    document.getElementById("inpOperatorName").value = state.operatorName || "";
    document.getElementById("inpAvGender").value = av.gender || "female";
    document.getElementById("inpAvSkin").value = av.skinTone || "#dca37c";
    document.getElementById("inpAvHairStyle").value = av.hairStyle || "wavy";
    document.getElementById("inpAvHairColor").value = av.hairColor || "#1b1918";
    document.getElementById("inpAvOutfit").value = av.outfitStyle || "harness";
    document.getElementById("inpAvUniformColor").value = av.uniformColor || "#94a3b8";
    document.getElementById("inpAvHelmetColor").value = av.helmetColor || "#f97316";
    document.getElementById("chkAvWatch").checked = Boolean(av.watch);
    document.getElementById("chkAvBelt").checked = Boolean(av.toolBelt);
    document.getElementById("chkAvBadge").checked = Boolean(av.badge);
    document.getElementById("chkAvVest").checked = Boolean(av.vest);
    document.getElementById("inpFieldNotes").value = state.fieldNotes || "";

    const doneCount = Object.keys(state.completedEncounters).length;
    document.getElementById("clipboardSummary").innerHTML = `
      <strong>Resumo de Telemetria da Squad:</strong><br/>
      • Encontros Concluídos (Bloco 1): <strong>${doneCount}/5</strong><br/>
      • Indicadores Atuais: <strong>OEE ${state.kpis.oee}%</strong> | <strong>SST ${state.kpis.sst}%</strong> | <strong>Fluxo ${state.kpis.fluxo}%</strong><br/>
      • EPIs NR-6 Equipados: <strong>${window.SimLab.State.getEpiCount()}/5</strong>
    `;

    document.getElementById("clipboardModal").classList.remove("hidden");
    refreshPortraits();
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
    ensureHudPortrait();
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