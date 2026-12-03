window.SimLab = window.SimLab || {};

(function () {
  let toastTimer = null;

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
        <canvas id="studioPortraitCanvas" width="240" height="280" style="width:176px;height:205px;border-radius:6px;border:2px solid #22d3ee;"></canvas>
        <button type="button" id="btnRandomAvatar" class="hud-btn" style="width:100%;">🎲 Aleatório</button>
      </div>
      <div class="form-grid" style="align-content:start;">
        <div class="form-group"><label for="inpSquadName">Squad / Equipe</label><input id="inpSquadName" type="text" /></div>
        <div class="form-group"><label for="inpOperatorName">Operador / Matrícula</label><input id="inpOperatorName" type="text" /></div>
        <div class="form-group"><label for="inpAvGender">Sexo / Biotipo</label>
          <select id="inpAvGender"><option value="female">Feminino</option><option value="male">Masculino</option></select>
        </div>
        <div class="form-group"><label for="inpAvSkin">Tom de Pele</label>
          <select id="inpAvSkin">
            <option value="#f3c6a5">Claro</option><option value="#dca37c">Médio / Pardo</option>
            <option value="#b97a52">Moreno</option><option value="#8d5534">Retinto Médio</option><option value="#5c351e">Retinto Escuro</option>
          </select>
        </div>
        <div class="form-group"><label for="inpAvHairStyle">Cabelo</label>
          <select id="inpAvHairStyle">
            <option value="wavy">Longo Ondulado</option><option value="bun">Coque Preso</option>
            <option value="short">Curto Clássico</option><option value="curly">Cacheado</option>
          </select>
        </div>
        <div class="form-group"><label for="inpAvHairColor">Cor do Cabelo</label>
          <select id="inpAvHairColor">
            <option value="#1b1918">Preto</option><option value="#4a2e1b">Castanho</option>
            <option value="#b78738">Loiro</option><option value="#8f341e">Ruivo</option>
          </select>
        </div>
        <div class="form-group"><label for="inpAvOutfit">Vestimenta</label>
          <select id="inpAvOutfit">
            <option value="harness">Camiseta + Suspensório Técnico</option><option value="coat">Jaleco Industrial</option>
            <option value="polo">Camisa Polo</option><option value="overall">Macacão</option>
          </select>
        </div>
        <div class="form-group"><label for="inpAvUniformColor">Cor da Roupa</label>
          <select id="inpAvUniformColor">
            <option value="#94a3b8">Cinza Técnico</option><option value="#1e3a5f">Azul SENAI</option>
            <option value="#374151">Grafite</option><option value="#14532d">Verde SST</option>
          </select>
        </div>
        <div class="form-group"><label for="inpAvHelmetColor">Cor do Capacete</label>
          <select id="inpAvHelmetColor">
            <option value="#f97316">Laranja Produção</option><option value="#f8fafc">Branco Engenharia</option>
            <option value="#eab308">Amarelo Operação</option><option value="#22c55e">Verde SST</option>
          </select>
        </div>
        <div class="form-group"><label>Acessórios</label>
          <div style="display:flex;flex-wrap:wrap;gap:8px;padding-top:4px;font-size:12px;">
            <label><input type="checkbox" id="chkAvWatch" /> Relógio</label>
            <label><input type="checkbox" id="chkAvBelt" /> Cinto</label>
            <label><input type="checkbox" id="chkAvBadge" /> Crachá</label>
            <label><input type="checkbox" id="chkAvVest" /> Colete</label>
          </div>
        </div>
      </div>`;

    modalBody.insertBefore(studio, modalBody.firstChild);

    const sync = () => {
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
      "inpAvGender", "inpAvSkin", "inpAvHairStyle", "inpAvHairColor",
      "inpAvOutfit", "inpAvUniformColor", "inpAvHelmetColor",
      "chkAvWatch", "chkAvBelt", "chkAvBadge", "chkAvVest"
    ].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener("change", sync);
    });

    document.getElementById("btnRandomAvatar").addEventListener("click", () => {
      const pick = (a) => a[Math.floor(Math.random() * a.length)];
      document.getElementById("inpAvGender").value = pick(["female", "male"]);
      document.getElementById("inpAvSkin").value = pick(["#f3c6a5", "#dca37c", "#b97a52", "#8d5534", "#5c351e"]);
      document.getElementById("inpAvHairStyle").value = pick(["wavy", "bun", "short", "curly"]);
      document.getElementById("inpAvUniformColor").value = pick(["#94a3b8", "#1e3a5f", "#374151", "#14532d"]);
      sync();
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
    const sc = window.SimLab.scenario;
    if (!sel || !sc) return;
    const state = window.SimLab.State.get();
    sel.innerHTML = "";

    sc.stages.forEach((stg, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      const locked = idx > state.unlockedUpTo;
      opt.textContent = `${locked ? "🔒 " : "▶ "}${stg.title}`;
      opt.disabled = locked;
      if (idx === state.activeEncounterIdx) opt.selected = true;
      sel.appendChild(opt);
    });
  }

  function refreshHud() {
    ensureHudPortrait();
    const state = window.SimLab.State.get();
    const sc = window.SimLab.scenario;
    const sim = window.SimLab.Engine.S();
    const kpis = window.SimLab.Engine.computeKpis();
    populateEncounters();
    refreshPortraits();

    const opEl = document.getElementById("hudOperatorName");
    if (opEl) opEl.textContent = `${state.operatorName} • ${state.squadName}`;

    const secLabel = document.getElementById("hudSectorLabel");
    if (secLabel) {
      secLabel.textContent =
        state.activeSector && sc.sectors[state.activeSector]
          ? sc.sectors[state.activeSector].name.toUpperCase()
          : "PÁTIO EXTERNO";
    }

    document.getElementById("valOee").textContent = `${kpis.oee}%`;
    document.getElementById("barOee").style.width = `${kpis.oee}%`;

    document.getElementById("valSst").textContent = `${kpis.sst}%`;
    document.getElementById("barSst").style.width = `${kpis.sst}%`;

    document.getElementById("valFluxo").textContent = `${kpis.fluxo}%`;
    document.getElementById("barFluxo").style.width = `${kpis.fluxo}%`;

    const epiStrip = document.getElementById("hudEpiStrip");
    if (epiStrip) {
      epiStrip.innerHTML = `<span>EPIs EM USO</span><strong>${window.SimLab.State.getEpiCount()} itens</strong>`;
    }

    const opStrip = document.getElementById("hudOpStrip");
    if (opStrip && sc) {
      opStrip.innerHTML = `<span>${sc.order.code}: ${Math.floor(sim.producedQty)}/${sc.order.targetQty} pçs</span><span>TURNO: ${sim.shiftMinutes.toFixed(0)} min</span>`;
    }

    const stg = sc && sc.stages[state.activeEncounterIdx];
    if (stg) {
      document.getElementById("hudMissionText").textContent = stg.objective;
      const targetSec = sc.sectors[stg.targetSector];
      if (targetSec) {
        document.getElementById("hudGpsTarget").textContent = `GPS: ${targetSec.name.toUpperCase()}`;
      }
    }
  }

  function renderWheel() {
    const state = window.SimLab.State.get();
    const sc = window.SimLab.scenario;
    const grid = document.getElementById("wheelGrid");
    if (!grid || !sc) return;

    const equippedEpis = sc.epis.filter((e) => state.equippedEpis[e.id]);
    const epiHtml = equippedEpis.length
      ? equippedEpis
          .map(
            (epi) => `
          <div class="wheel-item equipped">
            <div class="wheel-item-icon">${epi.icon}</div>
            <div class="wheel-item-title">${epi.name}</div>
            <div class="wheel-item-sub">✓ EQUIPADO NO VESTIÁRIO</div>
          </div>`
          )
          .join("")
      : `<div class="summary-box" style="grid-column:1/-1;">Nenhum EPI equipado ainda. Vá até a <strong>Portaria &amp; Vestiário SST</strong> para selecionar os EPIs da operação.</div>`;

    const toolHtml = sc.tools
      .map((tool) => {
        const active = state.activeTool === tool.id;
        return `
          <button class="wheel-item ${active ? "equipped" : ""}" data-wheel-tool="${tool.id}">
            <div class="wheel-item-icon">${tool.icon}</div>
            <div class="wheel-item-title">${tool.name}</div>
            <div class="wheel-item-sub">${active ? "★ ATIVA • " : ""}${tool.norm}</div>
          </button>`;
      })
      .join("");

    grid.innerHTML = epiHtml + toolHtml;
    grid.querySelectorAll("[data-wheel-tool]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTool = btn.getAttribute("data-wheel-tool");
        window.SimLab.State.save();
        renderWheel();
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
    const sim = window.SimLab.Engine.S();
    const kpis = window.SimLab.Engine.computeKpis();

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

    document.getElementById("clipboardSummary").innerHTML = `
      <strong>Indicadores Reais Calculados do Turno:</strong><br/>
      • Disponibilidade: <strong>${kpis.oee}%</strong> | SST: <strong>${kpis.sst}%</strong> | Fluxo/Acuracidade: <strong>${kpis.fluxo}%</strong><br/>
      • OP-2026-041: <strong>${Math.floor(sim.producedQty)}/40 peças</strong> | Tempo Decorrido: <strong>${sim.shiftMinutes.toFixed(1)} min</strong>
    `;
    document.getElementById("clipboardModal").classList.remove("hidden");
    refreshPortraits();
  }
  function closeClipboard() {
    document.getElementById("clipboardModal").classList.add("hidden");
  }

  function openTeacher() {
    const state = window.SimLab.State.get();
    const sim = window.SimLab.Engine.S();
    const kpis = window.SimLab.Engine.computeKpis();
    const pareto = window.SimLab.Engine.getParetoData();

    const stopsHtml = pareto
      .map((p) => `• ${p.cause}: <strong>${p.minutes.toFixed(1)} min</strong> (${p.pct}%)`)
      .join("<br/>");

    const occHtml = sim.occurrenceChoices.length
      ? sim.occurrenceChoices.map((o) => `• ${o.occurrence} → <strong>${o.chosen}</strong>`).join("<br/>")
      : "• Nenhuma ocorrência respondida ainda.";

    document.getElementById("teacherStats").innerHTML = `
      <strong>Aluno / Squad:</strong> ${state.operatorName} (${state.squadName})<br/>
      <strong>KPIs Reais:</strong> Disponibilidade ${kpis.oee}% • SST ${kpis.sst}% • Fluxo/Acuracidade ${kpis.fluxo}%<br/>
      <strong>Acuracidade OP:</strong> ${sim.opCalcAccuracy}% | <strong>Acuracidade Kit:</strong> ${sim.kitAccuracy}% | <strong>Qualidade:</strong> ${sim.qualityScore}% | <strong>CONAMA 275:</strong> ${sim.wasteScore}%<br/><br/>
      <strong>Paradas Reais Causadas no Turno:</strong><br/>${stopsHtml}<br/><br/>
      <strong>Decisões Éticas / SST:</strong><br/>${occHtml}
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
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 3800);
  }

  function bindEvents() {
    document.getElementById("encounterSelect").addEventListener("change", (e) => {
      const idx = parseInt(e.target.value, 10);
      if (!Number.isNaN(idx)) {
        window.SimLab.State.get().activeEncounterIdx = idx;
        window.SimLab.State.save();
        refreshHud();
      }
    });

    document.getElementById("btnOpenWheel").addEventListener("click", openWheel);
    document.getElementById("btnCloseWheel").addEventListener("click", closeWheel);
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

    document.getElementById("btnSaveJson").addEventListener("click", () => window.SimLab.State.exportJsonFile());
    document.getElementById("btnLoadJson").addEventListener("click", () => document.getElementById("fileLoadJson").click());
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

    document.getElementById("btnExportCsv").addEventListener("click", () => window.SimLab.State.exportCsvFile());
    document.getElementById("btnOpenTeacher").addEventListener("click", openTeacher);
    document.getElementById("btnCloseTeacher").addEventListener("click", closeTeacher);

    document.getElementById("btnUnlockAll").addEventListener("click", () => {
      const state = window.SimLab.State.get();
      state.unlockedUpTo = window.SimLab.scenario.stages.length - 1;
      window.SimLab.State.save();
      refreshHud();
      openTeacher();
    });

    document.getElementById("btnResetShift").addEventListener("click", () => {
      if (confirm("Reiniciar todo o turno e limpar telemetria neste navegador?")) {
        window.SimLab.State.resetAll();
        window.SimLab.Labs.closeSector();
        closeTeacher();
        refreshHud();
      }
    });

    document.getElementById("btnExitSector").addEventListener("click", () => window.SimLab.ParkEngine.exitSector());
    document.getElementById("actionPrompt").addEventListener("click", () => window.SimLab.ParkEngine.triggerPrimaryAction());

    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      if (e.key === "Tab") {
        e.preventDefault();
        document.getElementById("wheelOverlay").classList.contains("hidden") ? openWheel() : closeWheel();
      } else if (e.key.toLowerCase() === "p") {
        e.preventDefault();
        document.getElementById("clipboardModal").classList.contains("hidden") ? openClipboard() : closeClipboard();
      } else if (e.key === "Escape") {
        closeWheel();
        closeClipboard();
        closeTeacher();
        if (window.SimLab.State.get().activeSector) window.SimLab.ParkEngine.exitSector();
      } else if ((e.key.toLowerCase() === "e" || e.key === "Enter") && window.SimLab.ParkEngine.hasActionAvailable()) {
        e.preventDefault();
        window.SimLab.ParkEngine.triggerPrimaryAction();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    ensureHudPortrait();
    window.SimLab.State.preloadAssets(() => refreshHud());
    window.SimLab.ParkEngine.init();
    bindEvents();
    refreshHud();

    const state = window.SimLab.State.get();
    if (state.activeSector) window.SimLab.Labs.openSector(state.activeSector);
  });

  window.SimLab.App = {
    refreshHud,
    renderWheel,
    showMissionToast
  };
})();