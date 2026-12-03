window.SimLab = window.SimLab || {};

(function () {
  function openSector(sectorId) {
    const sector = window.SimLab.DATA.sectors[sectorId];
    if (!sector) return;

    const state = window.SimLab.State.get();
    state.activeSector = sectorId;
    window.SimLab.State.save();

    document.getElementById("sectorSubtitle").textContent = sector.code;
    document.getElementById("sectorTitle").textContent = sector.name;
    document.getElementById("sectorPanel").classList.remove("hidden");

    renderSectorPanel();
    if (window.SimLab.App && window.SimLab.App.refreshHud) {
      window.SimLab.App.refreshHud();
    }
  }

  function closeSector() {
    const state = window.SimLab.State.get();
    state.activeSector = null;
    window.SimLab.State.save();

    document.getElementById("sectorPanel").classList.add("hidden");
    if (window.SimLab.App && window.SimLab.App.refreshHud) {
      window.SimLab.App.refreshHud();
    }
  }

  function getHotspots(sectorId) {
    const state = window.SimLab.State.get();
    if (sectorId === "portaria") {
      const epiDone = window.SimLab.State.getEpiCount() === 5;
      return [
        { id: "bancada_epi", x: 0.56, y: 0.56, label: "Bancada EPIs NR-6", done: epiDone },
        { id: "armarios_ca", x: 0.25, y: 0.45, label: "Conferência CA / Guarda", done: epiDone }
      ];
    }
    if (sectorId === "prensa01") {
      return [
        { id: "cortinaLuz", x: 0.46, y: 0.44, label: "Cortina de Luz NR-12", done: state.prensaChecks.cortinaLuz },
        { id: "bimanual", x: 0.62, y: 0.58, label: "Comando Bimanual", done: state.prensaChecks.bimanual },
        { id: "bandejaOleo", x: 0.42, y: 0.68, label: "Contenção Óleo & LOTO", done: state.prensaChecks.bandejaOleo }
      ];
    }
    if (sectorId === "almoxarifado") {
      const f = state.fiveSChecks;
      return [
        { id: "corredor", x: 0.48, y: 0.64, label: "Corredor (Seiri / Seiton)", done: f.seiri && f.seiton },
        { id: "bancada", x: 0.66, y: 0.54, label: "Bancada (Seiso)", done: f.seiso },
        { id: "estantes", x: 0.34, y: 0.42, label: "Estantes QR (Seiketsu / Shitsuke)", done: f.seiketsu && f.shitsuke }
      ];
    }
    if (sectorId === "kaizen") {
      const k = state.kaizenChecks;
      return [
        { id: "paretoOk", x: 0.36, y: 0.34, label: "Monitor Pareto 80/20", done: k.paretoOk },
        { id: "ishikawaOk", x: 0.65, y: 0.36, label: "Quadro Ishikawa 6M", done: k.ishikawaOk },
        { id: "plan5w2hOk", x: 0.50, y: 0.62, label: "Mesa Plano 5W2H", done: k.plan5w2hOk }
      ];
    }
    return [];
  }

  function handleCanvasClick(sectorId, cx, cy, cw, ch) {
    const img = window.SimLab.State.getAssetImage(sectorId);
    const drawerShift = cw > 900 ? 395 : 0;
    const vp = window.SimLab.ParkEngine.getCoverRect(cw, ch, img, drawerShift);
    const hotspots = getHotspots(sectorId);

    for (const hs of hotspots) {
      const hx = vp.x + hs.x * vp.w;
      const hy = vp.y + hs.y * vp.h;
      if (Math.hypot(cx - hx, cy - hy) <= 34) {
        triggerHotspot(sectorId, hs.id);
        return;
      }
    }
  }

  function triggerHotspot(sectorId, hotspotId) {
    const state = window.SimLab.State.get();

    if (sectorId === "portaria") {
      equipAllEpis();
      return;
    }

    if (sectorId === "prensa01") {
      if (window.SimLab.State.getEpiCount() < 5) {
        alert("Alerta NR-6: Equipe os 5 EPIs na Portaria SST (ou na Roda Tática [TAB]) antes de operar a Prensa 01.");
        return;
      }
      if (hotspotId in state.prensaChecks) {
        state.prensaChecks[hotspotId] = true;
        validatePrensaEncounter();
      }
    }

    if (sectorId === "almoxarifado") {
      if (hotspotId === "corredor") {
        state.fiveSChecks.seiri = true;
        state.fiveSChecks.seiton = true;
      } else if (hotspotId === "bancada") {
        state.fiveSChecks.seiso = true;
      } else if (hotspotId === "estantes") {
        state.fiveSChecks.seiketsu = true;
        state.fiveSChecks.shitsuke = true;
      }
      validateFiveSEncounter();
    }

    if (sectorId === "kaizen") {
      if (hotspotId in state.kaizenChecks) {
        state.kaizenChecks[hotspotId] = true;
        validateKaizenEncounters();
      }
    }

    window.SimLab.State.save();
    renderSectorPanel();
    if (window.SimLab.App) window.SimLab.App.refreshHud();
  }

  function equipAllEpis() {
    const state = window.SimLab.State.get();
    Object.keys(state.equippedEpis).forEach((k) => {
      state.equippedEpis[k] = true;
    });
    window.SimLab.State.save();
    window.SimLab.State.completeEncounter("enc01", "KIT NR-6 EQUIPADO COM SUCESSO");
    renderSectorPanel();
    if (window.SimLab.App) window.SimLab.App.refreshHud();
  }

  function validatePrensaEncounter() {
    const c = window.SimLab.State.get().prensaChecks;
    if (c.cortinaLuz && c.bimanual && c.bandejaOleo) {
      window.SimLab.State.completeEncounter("enc02", "PRENSA 01 VALIDADA (NR-12)");
    }
  }

  function validateFiveSEncounter() {
    const f = window.SimLab.State.get().fiveSChecks;
    if (f.seiri && f.seiton && f.seiso && f.seiketsu && f.shitsuke) {
      window.SimLab.State.completeEncounter("enc03", "PROGRAMA 5S IMPLANTADO NO ALMOXARIFADO");
    }
  }

  function validateKaizenEncounters() {
    const k = window.SimLab.State.get().kaizenChecks;
    if (k.paretoOk) {
      window.SimLab.State.completeEncounter("enc04", "ANÁLISE DE PARETO 80/20 CONCLUÍDA");
    }
    if (k.paretoOk && k.ishikawaOk && k.plan5w2hOk) {
      window.SimLab.State.completeEncounter("enc05", "ISHIKAWA & PLANO 5W2H APROVADOS");
    }
  }

  function renderSectorPanel() {
    const state = window.SimLab.State.get();
    const body = document.getElementById("sectorBody");
    if (!body || !state.activeSector) return;

    if (state.activeSector === "portaria") {
      const epiCount = window.SimLab.State.getEpiCount();
      const itemsHtml = window.SimLab.DATA.epis
        .map((epi) => {
          const active = state.equippedEpis[epi.id];
          return `
            <div class="task-card ${active ? "done" : ""}">
              <div class="task-card-header">
                <span>${epi.icon} ${epi.name}</span>
                <span class="status-chip">${active ? "CA OK • EQUIPADO" : "PENDENTE"}</span>
              </div>
              <div style="color:var(--text-dim);font-size:12px;">${epi.norm}</div>
              <div class="task-actions">
                <button class="hud-btn ${active ? "" : "hud-btn-accent"}" data-toggle-epi="${epi.id}">
                  ${active ? "Remover EPI" : "Equipar EPI"}
                </button>
              </div>
            </div>`;
        })
        .join("");

      body.innerHTML = `
        <div class="summary-box">
          <strong>Encontro 01 — Integração NR-6:</strong> Clique nos itens abaixo ou nos pontos luminosos sobre a bancada para equipar todos os 5 EPIs obrigatórios (${epiCount}/5).
          <div class="task-actions">
            <button id="btnPanelEquipAll" class="hud-btn hud-btn-accent">⚡ Equipar Kit NR-6 Completo</button>
          </div>
        </div>
        ${itemsHtml}
      `;

      body.querySelectorAll("[data-toggle-epi]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.getAttribute("data-toggle-epi");
          state.equippedEpis[id] = !state.equippedEpis[id];
          window.SimLab.State.save();
          if (window.SimLab.State.getEpiCount() === 5) {
            window.SimLab.State.completeEncounter("enc01", "KIT NR-6 EQUIPADO COM SUCESSO");
          }
          renderSectorPanel();
          if (window.SimLab.App) window.SimLab.App.refreshHud();
        });
      });

      const btnAll = document.getElementById("btnPanelEquipAll");
      if (btnAll) btnAll.addEventListener("click", equipAllEpis);
      return;
    }

    if (state.activeSector === "prensa01") {
      const epiOk = window.SimLab.State.getEpiCount() === 5;
      const c = state.prensaChecks;
      const checks = [
        {
          key: "cortinaLuz",
          title: "1. Cortina de Luz Óptica (NR-12)",
          desc: "Interromper feixe infravermelho e confirmar parada imediata do martelo da prensa."
        },
        {
          key: "bimanual",
          title: "2. Comando Bimanual Síncrono",
          desc: "Validar acionamento simultâneo das duas mãos com retardo máximo de 0,5s."
        },
        {
          key: "bandejaOleo",
          title: "3. Contenção Hidráulica & Bloqueio LOTO",
          desc: "Instalar bandeja de contenção no microvazamento e sinalizar etiqueta de manutenção."
        }
      ];

      body.innerHTML = `
        ${
          !epiOk
            ? `<div class="summary-box" style="border-color:var(--accent-red);">
                <strong>⚠️ Bloqueio NR-6:</strong> Você está com ${window.SimLab.State.getEpiCount()}/5 EPIs. Equipe o kit completo antes de inspecionar a prensa.
                <div class="task-actions"><button id="btnQuickEpiPrensa" class="hud-btn hud-btn-accent">Equipar EPIs Agora</button></div>
              </div>`
            : `<div class="summary-box"><strong>Encontro 02 — Inspeção NR-12:</strong> Clique nos 3 pontos numerados na imagem da Prensa 01 ou valide cada item abaixo.</div>`
        }
        ${checks
          .map(
            (item) => `
          <div class="task-card ${c[item.key] ? "done" : ""}">
            <div class="task-card-header">
              <span>${item.title}</span>
              <span class="status-chip">${c[item.key] ? "VALIDADO" : "INSPECIONAR"}</span>
            </div>
            <div style="color:var(--text-dim);font-size:12px;">${item.desc}</div>
            <div class="task-actions">
              <button class="hud-btn hud-btn-accent" data-prensa-check="${item.key}" ${!epiOk ? "disabled" : ""}>
                ${c[item.key] ? "✓ Item Conforme" : "Executar Teste NR-12"}
              </button>
            </div>
          </div>`
          )
          .join("")}
      `;

      const qBtn = document.getElementById("btnQuickEpiPrensa");
      if (qBtn) qBtn.addEventListener("click", equipAllEpis);

      body.querySelectorAll("[data-prensa-check]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-prensa-check");
          triggerHotspot("prensa01", k);
        });
      });
      return;
    }

    if (state.activeSector === "almoxarifado") {
      const f = state.fiveSChecks;
      const senses = [
        { key: "seiri", title: "1S • Seiri (Utilização)", desc: "Segregar caixas obsoletas e sucatas do corredor principal." },
        { key: "seiton", title: "2S • Seiton (Ordenação)", desc: "Alinhar paletes nas baias demarcadas e liberar faixa da empilhadeira." },
        { key: "seiso", title: "3S • Seiso (Limpeza)", desc: "Remover resíduos metálicos e poeira da bancada de separação." },
        { key: "seiketsu", title: "4S • Seiketsu (Padronização)", desc: "Identificar estantes e caixas com etiquetas visuais e QR Code." },
        { key: "shitsuke", title: "5S • Shitsuke (Disciplina)", desc: "Registrar checklist padrão de auditoria diária do turno." }
      ];

      body.innerHTML = `
        <div class="summary-box">
          <strong>Encontro 03 — Programa 5S:</strong> Execute os 5 sensos para desobstruir o fluxo logístico do Almoxarifado.
        </div>
        ${senses
          .map(
            (s) => `
          <div class="task-card ${f[s.key] ? "done" : ""}">
            <div class="task-card-header">
              <span>${s.title}</span>
              <span class="status-chip">${f[s.key] ? "APLICADO" : "PENDENTE"}</span>
            </div>
            <div style="color:var(--text-dim);font-size:12px;">${s.desc}</div>
            <div class="task-actions">
              <button class="hud-btn hud-btn-accent" data-fives-key="${s.key}">
                ${f[s.key] ? "✓ Concluído" : "Aplicar Senso"}
              </button>
            </div>
          </div>`
          )
          .join("")}
      `;

      body.querySelectorAll("[data-fives-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const k = btn.getAttribute("data-fives-key");
          state.fiveSChecks[k] = true;
          validateFiveSEncounter();
          window.SimLab.State.save();
          renderSectorPanel();
          if (window.SimLab.App) window.SimLab.App.refreshHud();
        });
      });
      return;
    }

    if (state.activeSector === "kaizen") {
      const k = state.kaizenChecks;
      body.innerHTML = `
        <div class="summary-box">
          <strong>Encontros 04 &amp; 05 — Engenharia &amp; Melhoria Contínua:</strong> Exporte os dados brutos de paradas para tabular no Excel/Calc e valide os 3 marcos abaixo.
          <div class="task-actions">
            <button id="btnSectorExportCsv" class="hud-btn">📊 Baixar Paradas (.CSV)</button>
          </div>
        </div>

        <div class="task-card ${k.paretoOk ? "done" : ""}">
          <div class="task-card-header">
            <span>[1] Encontro 04 • Gráfico de Pareto (80/20)</span>
            <span class="status-chip">${k.paretoOk ? "GARGALO IDENTIFICADO" : "ANALISAR"}</span>
          </div>
          <div style="color:var(--text-dim);font-size:12px;">
            Total parado no turno: <strong>405 min</strong>. A <strong>Prensa Hidráulica 01</strong> concentra <strong>240 min (59,3%)</strong> das perdas.
          </div>
          <div class="task-actions">
            <button class="hud-btn hud-btn-accent" data-kaizen-step="paretoOk">
              ${k.paretoOk ? "✓ Prioridade Prensa 01 Confirmada" : "Confirmar Gargalo Vital (Prensa 01)"}
            </button>
          </div>
        </div>

        <div class="task-card ${k.ishikawaOk ? "done" : ""}">
          <div class="task-card-header">
            <span>[2] Encontro 05 • Diagrama de Ishikawa (6M)</span>
            <span class="status-chip">${k.ishikawaOk ? "CAUSA-RAIZ OK" : "PENDENTE"}</span>
          </div>
          <div style="color:var(--text-dim);font-size:12px;">
            Causa-raiz mapeada em <strong>Máquina &amp; Método</strong>: desalinhamento do suporte da cortina de luz e ausência de inspeção preventiva semanal.
          </div>
          <div class="task-actions">
            <button class="hud-btn hud-btn-accent" data-kaizen-step="ishikawaOk" ${!k.paretoOk ? "disabled" : ""}>
              ${k.ishikawaOk ? "✓ Ishikawa Validado" : "Validar Causa-Raiz (6M)"}
            </button>
          </div>
        </div>

        <div class="task-card ${k.plan5w2hOk ? "done" : ""}">
          <div class="task-card-header">
            <span>[3] Encontro 05 • Plano de Ação 5W2H</span>
            <span class="status-chip">${k.plan5w2hOk ? "PLANO APROVADO" : "PENDENTE"}</span>
          </div>
          <div style="color:var(--text-dim);font-size:12px;">
            <strong>What:</strong> Fixação rígida do sensor NR-12 + checklist autônomo.<br/>
            <strong>Who / When:</strong> Manutenção &amp; Squad Alpha • Turno Atual.
          </div>
          <div class="task-actions">
            <button class="hud-btn hud-btn-accent" data-kaizen-step="plan5w2hOk" ${!k.ishikawaOk ? "disabled" : ""}>
              ${k.plan5w2hOk ? "✓ 5W2H Emitido" : "Aprovar Plano 5W2H"}
            </button>
          </div>
        </div>
      `;

      const csvBtn = document.getElementById("btnSectorExportCsv");
      if (csvBtn) csvBtn.addEventListener("click", () => window.SimLab.State.exportCsvFile());

      body.querySelectorAll("[data-kaizen-step]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const step = btn.getAttribute("data-kaizen-step");
          triggerHotspot("kaizen", step);
        });
      });
    }
  }

  window.SimLab.Labs = {
    openSector,
    closeSector,
    renderSectorPanel,
    getHotspots,
    handleCanvasClick,
    triggerHotspot
  };
})();