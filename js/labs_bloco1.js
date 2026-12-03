window.SimLab = window.SimLab || {};

(function () {
  let focusedHotspotId = null;

  function getHotspots(sectorId) {
    const st = window.SimLab.State.get();

    if (sectorId === "portaria") {
      const e = st.equippedEpis;
      return [
        {
          id: "armario_cabeca",
          label: "Armário EPIs Cabeça/Face",
          x: 0.30,
          y: 0.56,
          standX: 0.30,
          standY: 0.66,
          done: Boolean(e.capacete && e.oculos && e.auricular)
        },
        {
          id: "bancada_membros",
          label: "Bancada Luvas & Botinas",
          x: 0.52,
          y: 0.58,
          standX: 0.52,
          standY: 0.67,
          done: Boolean(e.luvas && e.botina)
        },
        {
          id: "terminal_dds",
          label: "Terminal DDS & Liberação NR-6",
          x: 0.72,
          y: 0.60,
          standX: 0.70,
          standY: 0.69,
          done: Boolean(st.completedEncounters.enc01)
        }
      ];
    }

    if (sectorId === "prensa01") {
      const p = st.prensaChecks;
      return [
        {
          id: "cortinaLuz",
          label: "Cortina de Luz NR-12",
          x: 0.44,
          y: 0.48,
          standX: 0.44,
          standY: 0.67,
          done: Boolean(p.cortinaLuz)
        },
        {
          id: "bandejaOleo",
          label: "Contenção Óleo & LOTO",
          x: 0.43,
          y: 0.63,
          standX: 0.43,
          standY: 0.71,
          done: Boolean(p.bandejaOleo)
        },
        {
          id: "bimanual",
          label: "Comando Bimanual",
          x: 0.75,
          y: 0.57,
          standX: 0.70,
          standY: 0.66,
          done: Boolean(p.bimanual)
        }
      ];
    }

    if (sectorId === "almoxarifado") {
      const f = st.fiveSChecks;
      return [
        { id: "seiri", label: "1S • Seiri (Utilização)", x: 0.24, y: 0.58, standX: 0.24, standY: 0.68, done: Boolean(f.seiri) },
        { id: "seiton", label: "2S • Seiton (Ordenação)", x: 0.38, y: 0.61, standX: 0.38, standY: 0.70, done: Boolean(f.seiton) },
        { id: "seiso", label: "3S • Seiso (Limpeza)", x: 0.52, y: 0.62, standX: 0.52, standY: 0.71, done: Boolean(f.seiso) },
        { id: "seiketsu", label: "4S • Seiketsu (Padronização)", x: 0.66, y: 0.61, standX: 0.66, standY: 0.70, done: Boolean(f.seiketsu) },
        { id: "shitsuke", label: "5S • Shitsuke (Disciplina)", x: 0.79, y: 0.58, standX: 0.77, standY: 0.68, done: Boolean(f.shitsuke) }
      ];
    }

    if (sectorId === "kaizen") {
      const k = st.kaizenChecks;
      return [
        {
          id: "quadro_pareto",
          label: "Quadro Pareto 80/20",
          x: 0.32,
          y: 0.54,
          standX: 0.32,
          standY: 0.66,
          done: Boolean(k.paretoOk)
        },
        {
          id: "mesa_ishikawa",
          label: "Mesa Ishikawa (6M)",
          x: 0.52,
          y: 0.56,
          standX: 0.52,
          standY: 0.74,
          done: Boolean(k.ishikawaOk)
        },
        {
          id: "painel_5w2h",
          label: "Plano de Ação 5W2H",
          x: 0.74,
          y: 0.56,
          standX: 0.72,
          standY: 0.68,
          done: Boolean(k.plan5w2hOk)
        }
      ];
    }

    return [];
  }

  function openSector(sectorId) {
    const sec = window.SimLab.DATA.sectors[sectorId];
    if (!sec) return;

    const st = window.SimLab.State.get();
    st.activeSector = sectorId;
    focusedHotspotId = null;
    window.SimLab.State.save();

    const panel = document.getElementById("sectorPanel");
    const sub = document.getElementById("sectorSubtitle");
    const title = document.getElementById("sectorTitle");
    if (sub) sub.textContent = sec.code;
    if (title) title.textContent = sec.name;
    if (panel) panel.classList.remove("hidden");

    renderSectorPanel();
    if (window.SimLab.App) window.SimLab.App.refreshHud();
  }

  function closeSector() {
    const st = window.SimLab.State.get();
    st.activeSector = null;
    focusedHotspotId = null;
    window.SimLab.State.save();

    const panel = document.getElementById("sectorPanel");
    if (panel) panel.classList.add("hidden");
    if (window.SimLab.App) window.SimLab.App.refreshHud();
  }

  function triggerHotspot(sectorId, hotspotId) {
    focusedHotspotId = hotspotId;
    const panel = document.getElementById("sectorPanel");
    if (panel && panel.classList.contains("hidden")) {
      panel.classList.remove("hidden");
    }
    renderSectorPanel();

    const body = document.getElementById("sectorBody");
    if (!body) return;
    const targetCard = body.querySelector(`[data-card-id="${hotspotId}"]`);
    if (targetCard) {
      targetCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }

  /* ===== RENDERIZAÇÃO DO PAINEL DE CADA SETOR ===== */
  function renderPortariaHtml(st) {
    const epiCount = window.SimLab.State.getEpiCount();
    const allEpis = epiCount === 5;
    const encDone = Boolean(st.completedEncounters.enc01);

    const epiCards = window.SimLab.DATA.epis
      .map((epi) => {
        const eq = Boolean(st.equippedEpis[epi.id]);
        const cardGroup = ["capacete", "oculos", "auricular"].includes(epi.id)
          ? "armario_cabeca"
          : "bancada_membros";
        return `
          <div class="task-card ${eq ? "done" : ""}" data-card-id="${cardGroup}">
            <div class="task-card-header">
              <span>${epi.icon} ${epi.name}</span>
              <span class="status-chip">${eq ? "EQUIPADO" : "PENDENTE"}</span>
            </div>
            <div style="color:var(--text-dim);font-size:12px;">${epi.norm}</div>
            <div class="task-actions">
              <button class="hud-btn ${eq ? "" : "hud-btn-accent"}" data-action="toggle-epi" data-epi="${epi.id}">
                ${eq ? "Remover EPI" : "Equipar EPI"}
              </button>
            </div>
          </div>`;
      })
      .join("");

    return `
      <div class="summary-box">
        <strong>Encontro 01 — Integração &amp; Segurança NR-6:</strong><br/>
        Antes de acessar as áreas industriais da NorteMetais, equipe os <strong>5 EPIs obrigatórios (${epiCount}/5)</strong> e valide o DDS de entrada.
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="hud-btn hud-btn-accent" data-action="equip-all-epi">⚡ Equipar Kit NR-6 Completo</button>
      </div>
      ${epiCards}
      <div class="task-card ${encDone ? "done" : ""}" data-card-id="terminal_dds">
        <div class="task-card-header">
          <span>🛡️ 3. Terminal DDS &amp; Liberação de Acesso</span>
          <span class="status-chip">${encDone ? "VALIDADO" : allEpis ? "PRONTO" : "BLOQUEADO"}</span>
        </div>
        <div style="color:var(--text-dim);font-size:12px;">
          Confirma inspeção visual dos CAs (Certificados de Aprovação) e ciência das rotas de fuga.
        </div>
        <div class="task-actions">
          <button class="hud-btn hud-btn-accent" data-action="confirm-dds" ${!allEpis ? "disabled style='opacity:0.45;cursor:not-allowed;'" : ""}>
            ${encDone ? "✓ Acesso Liberado ao Chão de Fábrica" : "Assinar DDS & Concluir Encontro 01"}
          </button>
        </div>
      </div>
    `;
  }

  function renderPrensaHtml(st) {
    const epiCount = window.SimLab.State.getEpiCount();
    const p = st.prensaChecks;
    const epiWarning =
      epiCount < 5
        ? `<div class="summary-box" style="border-color:var(--accent-red);background:rgba(127,29,29,0.32);">
            ⚠️ <strong>Alerta SST (NR-6):</strong> Você entrou na área da Prensa 01 com apenas <strong>${epiCount}/5 EPIs</strong>. Recomenda-se equipar o kit completo na Roda Tática [TAB].
           </div>`
        : "";

    const items = [
      {
        key: "cortinaLuz",
        title: "1. Cortina de Luz Óptica (NR-12)",
        desc: "Simular interrupção do feixe infravermelho frontal e medir tempo de parada do martelo (< 120 ms).",
        btn: "Testar Interrupção do Feixe"
      },
      {
        key: "bandejaOleo",
        title: "2. Contenção Hidráulica & Bloqueio LOTO",
        desc: "Verificar dique de contenção de óleo sob o bloco hidráulico e ponto de seccionamento elétrico/pneumático.",
        btn: "Validar Contenção & LOTO"
      },
      {
        key: "bimanual",
        title: "3. Comando Bimanual Sincronizado",
        desc: "Validar simultaneidade (< 0,5 s) e proteção mecânica contra acionamento acidental no pedestal.",
        btn: "Testar Simultaneidade Bimanual"
      }
    ];

    const cards = items
      .map((it) => {
        const ok = Boolean(p[it.key]);
        return `
          <div class="task-card ${ok ? "done" : ""}" data-card-id="${it.key}">
            <div class="task-card-header">
              <span>${it.title}</span>
              <span class="status-chip">${ok ? "CONFORME" : "INSPECIONAR"}</span>
            </div>
            <div style="color:var(--text-dim);font-size:12px;">${it.desc}</div>
            <div class="task-actions">
              <button class="hud-btn ${ok ? "" : "hud-btn-accent"}" data-action="check-prensa" data-key="${it.key}">
                ${ok ? "✓ Item Aprovado" : it.btn}
              </button>
            </div>
          </div>`;
      })
      .join("");

    return `
      ${epiWarning}
      <div class="summary-box">
        <strong>Encontro 02 — Auditoria NR-12 (Prensa Hidráulica 01):</strong><br/>
        Caminhe até os 3 pontos numerados ao redor da prensa e valide os dispositivos de segurança intrínseca.
      </div>
      ${cards}
    `;
  }

  function renderAlmoxarifadoHtml(st) {
    const f = st.fiveSChecks;
    const sensos = [
      {
        key: "seiri",
        title: "1S • Seiri (Senso de Utilização)",
        desc: "Separar retalhos metálicos obsoletos e ferramentas danificadas aplicando Etiqueta Vermelha de descarte.",
        btn: "Aplicar Etiqueta Vermelha"
      },
      {
        key: "seiton",
        title: "2S • Seiton (Senso de Ordenação)",
        desc: "Endereçar prateleiras por curva ABC e demarcar corredores logísticos para eliminar atraso na Linha B.",
        btn: "Endereçar Corredores & Racks"
      },
      {
        key: "seiso",
        title: "3S • Seiso (Senso de Limpeza)",
        desc: "Remover cavacos e manchas de fluido de corte no piso para prevenir escorregamento e contaminação.",
        btn: "Executar Limpeza & Inspeção"
      },
      {
        key: "seiketsu",
        title: "4S • Seiketsu (Senso de Padronização)",
        desc: "Fixar gestão à vista (faixas verde/amarelo/vermelho) para níveis mínimo e máximo de insumos.",
        btn: "Implantar Gestão à Vista"
      },
      {
        key: "shitsuke",
        title: "5S • Shitsuke (Senso de Disciplina)",
        desc: "Instituir checklist rápido de 5 minutos na troca de turno entre os operadores do almoxarifado.",
        btn: "Ativar Auditoria de Turno"
      }
    ];

    const cards = sensos
      .map((s) => {
        const ok = Boolean(f[s.key]);
        return `
          <div class="task-card ${ok ? "done" : ""}" data-card-id="${s.key}">
            <div class="task-card-header">
              <span>${s.title}</span>
              <span class="status-chip">${ok ? "IMPLANTADO" : "PENDENTE"}</span>
            </div>
            <div style="color:var(--text-dim);font-size:12px;">${s.desc}</div>
            <div class="task-actions">
              <button class="hud-btn ${ok ? "" : "hud-btn-accent"}" data-action="check-5s" data-key="${s.key}">
                ${ok ? "✓ Senso Concluído" : s.btn}
              </button>
            </div>
          </div>`;
      })
      .join("");

    return `
      <div class="summary-box">
        <strong>Encontro 03 — Programa 5S &amp; Fluxo Logístico:</strong><br/>
        Percorra os corredores do Almoxarifado Central e implante os 5 Sensos para destravar o abastecimento das linhas.
      </div>
      ${cards}
    `;
  }

  function renderKaizenHtml(st) {
    const k = st.kaizenChecks;
    const rows = window.SimLab.DATA.stoppagesCsv;
    const totalMin = rows.reduce((acc, r) => acc + r.minutos, 0);

    const barsHtml = rows
      .map((r) => {
        const pct = Math.round((r.minutos / totalMin) * 100);
        return `
          <div style="margin-bottom:6px;">
            <div style="display:flex;justify-content:space-between;font-size:11px;">
              <span>${r.equipamento} — ${r.motivo}</span>
              <strong style="font-family:var(--font-mono);color:var(--accent-amber);">${r.minutos}m (${pct}%)</strong>
            </div>
            <div class="kpi-track"><div class="kpi-fill fill-fluxo" style="width:${pct}%"></div></div>
          </div>`;
      })
      .join("");

    return `
      <div class="summary-box">
        <strong>Encontros 04 &amp; 05 — Sala Kaizen (Pareto 80/20, Ishikawa &amp; 5W2H):</strong><br/>
        Analise os apontamentos de parada do turno (Total: <strong>${totalMin} min</strong>) e defina o plano de melhoria.
      </div>

      <div class="task-card ${k.paretoOk ? "done" : ""}" data-card-id="quadro_pareto">
        <div class="task-card-header">
          <span>📈 1. Estratificação &amp; Pareto 80/20 (Encontro 04)</span>
          <span class="status-chip">${k.paretoOk ? "GARGALO IDENTIFICADO" : "ANÁLISE"}</span>
        </div>
        <div style="margin:8px 0;">${barsHtml}</div>
        <div style="font-size:12px;color:var(--text-dim);margin-bottom:6px;">
          Qual equipamento concentra os "poucos vitais" (59% do tempo perdido)?
        </div>
        <div class="task-actions">
          <button class="hud-btn ${k.paretoOk ? "hud-btn-accent" : ""}" data-action="select-pareto" data-choice="prensa01">
            Prensa Hidráulica 01 (240 min)
          </button>
          <button class="hud-btn" data-action="select-pareto" data-choice="solda">
            Célula Solda MIG (25 min)
          </button>
        </div>
      </div>

      <div class="task-card ${k.ishikawaOk ? "done" : ""}" data-card-id="mesa_ishikawa">
        <div class="task-card-header">
          <span>🐟 2. Diagrama de Ishikawa — 6M (Encontro 05)</span>
          <span class="status-chip">${k.ishikawaOk ? "CAUSA-RAIZ OK" : "DIAGNÓSTICO"}</span>
        </div>
        <div style="font-size:12px;color:var(--text-dim);">
          Efeito: <strong>145 min de parada por falha intermitente na cortina de luz NR-12</strong>. Selecione a causa-raiz prioritária:
        </div>
        <div class="task-actions">
          <button class="hud-btn ${k.ishikawaOk ? "hud-btn-accent" : ""}" data-action="select-ishikawa" data-choice="maquina">
            Máquina: Suporte sensor desalinhado + vibração
          </button>
          <button class="hud-btn" data-action="select-ishikawa" data-choice="clima">
            Meio Ambiente: Temperatura externa do pátio
          </button>
        </div>
      </div>

      <div class="task-card ${k.plan5w2hOk ? "done" : ""}" data-card-id="painel_5w2h">
        <div class="task-card-header">
          <span>📋 3. Plano de Ação 5W2H (Encontro 05)</span>
          <span class="status-chip">${k.plan5w2hOk ? "APROVADO" : "PENDENTE"}</span>
        </div>
        <div style="font-size:12px;color:var(--text-dim);line-height:1.45;">
          • <strong>What:</strong> Instalar coxim antivibração no suporte da cortina NR-12 e vedação do bloco.<br/>
          • <strong>Who / When:</strong> Manutenção + Operação Linha A • Próxima janela preventiva.<br/>
          • <strong>How Much:</strong> R$ 480,00 (ROI estimado em 2 turnos).
        </div>
        <div class="task-actions">
          <button class="hud-btn hud-btn-accent" data-action="approve-5w2h" ${!k.paretoOk || !k.ishikawaOk ? "disabled style='opacity:0.45;cursor:not-allowed;'" : ""}>
            ${k.plan5w2hOk ? "✓ Plano 5W2H Registrado na Prancheta" : "Aprovar 5W2H & Concluir Bloco 1"}
          </button>
        </div>
      </div>
    `;
  }

  function renderSectorPanel() {
    const body = document.getElementById("sectorBody");
    if (!body) return;
    const st = window.SimLab.State.get();
    const secId = st.activeSector;

    if (secId === "portaria") body.innerHTML = renderPortariaHtml(st);
    else if (secId === "prensa01") body.innerHTML = renderPrensaHtml(st);
    else if (secId === "almoxarifado") body.innerHTML = renderAlmoxarifadoHtml(st);
    else if (secId === "kaizen") body.innerHTML = renderKaizenHtml(st);
    else body.innerHTML = "";
  }

  function bindPanelDelegation() {
    const body = document.getElementById("sectorBody");
    if (!body) return;

    body.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn || btn.disabled) return;

      const action = btn.getAttribute("data-action");
      const st = window.SimLab.State.get();

      if (action === "toggle-epi") {
        const epiId = btn.getAttribute("data-epi");
        st.equippedEpis[epiId] = !st.equippedEpis[epiId];
        window.SimLab.State.save();
        renderSectorPanel();
        if (window.SimLab.App) window.SimLab.App.refreshHud();
        return;
      }

      if (action === "equip-all-epi") {
        Object.keys(st.equippedEpis).forEach((k) => {
          st.equippedEpis[k] = true;
        });
        window.SimLab.State.save();
        renderSectorPanel();
        if (window.SimLab.App) window.SimLab.App.refreshHud();
        return;
      }

      if (action === "confirm-dds") {
        if (window.SimLab.State.getEpiCount() === 5) {
          window.SimLab.State.completeEncounter("enc01", "ENCONTRO 01 • NR-6 VALIDADA");
          renderSectorPanel();
          if (window.SimLab.App) window.SimLab.App.refreshHud();
        }
        return;
      }

      if (action === "check-prensa") {
        const key = btn.getAttribute("data-key");
        st.prensaChecks[key] = true;
        window.SimLab.State.save();

        const p = st.prensaChecks;
        if (p.cortinaLuz && p.bimanual && p.bandejaOleo) {
          window.SimLab.State.completeEncounter("enc02", "ENCONTRO 02 • PRENSA NR-12 APROVADA");
        }
        renderSectorPanel();
        if (window.SimLab.App) window.SimLab.App.refreshHud();
        return;
      }

      if (action === "check-5s") {
        const key = btn.getAttribute("data-key");
        st.fiveSChecks[key] = true;
        window.SimLab.State.save();

        const f = st.fiveSChecks;
        if (f.seiri && f.seiton && f.seiso && f.seiketsu && f.shitsuke) {
          window.SimLab.State.completeEncounter("enc03", "ENCONTRO 03 • PROGRAMA 5S IMPLANTADO");
        }
        renderSectorPanel();
        if (window.SimLab.App) window.SimLab.App.refreshHud();
        return;
      }

      if (action === "select-pareto") {
        const choice = btn.getAttribute("data-choice");
        if (choice !== "prensa01") {
          alert("Observe o gráfico: a Célula Solda MIG representa apenas 6% das paradas. Selecione o equipamento com maior impacto acumulado (regra 80/20).");
          return;
        }
        st.kaizenChecks.paretoOk = true;
        window.SimLab.State.completeEncounter("enc04", "ENCONTRO 04 • GARGALO PARETO IDENTIFICADO");
        window.SimLab.State.save();
        renderSectorPanel();
        if (window.SimLab.App) window.SimLab.App.refreshHud();
        return;
      }

      if (action === "select-ishikawa") {
        const choice = btn.getAttribute("data-choice");
        if (choice !== "maquina") {
          alert("A falha ocorre por desalinhamento mecânico e vibração no sensor óptico. Selecione a causa-raiz ligada à Máquina.");
          return;
        }
        st.kaizenChecks.ishikawaOk = true;
        window.SimLab.State.save();
        renderSectorPanel();
        return;
      }

      if (action === "approve-5w2h") {
        st.kaizenChecks.plan5w2hOk = true;
        const noteTag = "[PLANO 5W2H APROVADO] Coxim antivibração na cortina NR-12 + vedação bloco Prensa 01.";
        if (!st.fieldNotes.includes(noteTag)) {
          st.fieldNotes = (st.fieldNotes ? st.fieldNotes + "\n\n" : "") + noteTag;
        }
        window.SimLab.State.completeEncounter("enc05", "BLOCO 1 CONCLUÍDO • PLANO 5W2H ATIVO");
        window.SimLab.State.save();
        renderSectorPanel();
        if (window.SimLab.App) window.SimLab.App.refreshHud();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", bindPanelDelegation);

  window.SimLab.Labs = {
    openSector,
    closeSector,
    renderSectorPanel,
    getHotspots,
    triggerHotspot
  };
})();