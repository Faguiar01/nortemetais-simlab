window.SimLab = window.SimLab || {};

(function () {
  function occurrenceBanner(sim) {
    const occ = sim.activeOccurrence;
    if (!occ) return "";
    const btns = occ.options
      .map(
        (opt, idx) =>
          `<button class="hud-btn ${idx === 0 ? "hud-btn-accent" : ""}" data-task-action="resolve-occ" data-idx="${idx}">${opt.label}</button>`
      )
      .join("");

    return `
      <div class="task-card" style="border-color:var(--accent-red);background:rgba(127,29,29,0.38);">
        <div class="task-card-header">
          <span>🚨 OCORRÊNCIA DE CHÃO DE FÁBRICA</span>
          <span class="status-chip">AÇÃO IMEDIATA</span>
        </div>
        <strong style="font-size:13px;">${occ.title}</strong>
        <div style="font-size:12px;color:#fecaca;">${occ.desc}</div>
        <div class="task-actions">${btns}</div>
      </div>`;
  }

  /* 1. Seleção de EPIs com distratores */
  function epiSelect(sim, hotspot) {
    const sc = window.SimLab.scenario;
    const st = window.SimLab.State.get();

    const itemsHtml = sc.epis
      .map((epi) => {
        const checked = Boolean(st.equippedEpis[epi.id]);
        return `
          <label style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;background:rgba(15,23,42,0.65);border:1px solid ${
            checked ? "var(--accent-cyan)" : "rgba(148,163,184,0.22)"
          };border-radius:3px;cursor:pointer;font-size:12px;">
            <span><input type="checkbox" data-task-action="toggle-epi" data-id="${epi.id}" ${checked ? "checked" : ""} /> ${epi.icon} <strong>${epi.name}</strong></span>
            <span style="color:var(--text-dim);font-size:11px;">${epi.norm}</span>
          </label>`;
      })
      .join("");

    return `
      <div class="task-card ${sim.epiValidated ? "done" : ""}" data-task-card="${hotspot.id}">
        <div class="task-card-header">
          <span>🦺 1. Seleção de EPIs para Estamparia &amp; Chapas</span>
          <span class="status-chip">${sim.epiValidated ? `SST: ${sim.epiScore}%` : "DECISÃO"}</span>
        </div>
        <div style="font-size:12px;color:var(--text-dim);">
          Atividade: <strong>Estampagem a frio, manuseio de chapas de aço com rebarba e ruído 88 dB</strong>. Selecione apenas os EPIs pertinentes (evite distratores):
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;margin:6px 0;">${itemsHtml}</div>
        ${sim.epiFeedback ? `<div class="summary-box">${sim.epiFeedback}</div>` : ""}
        <div class="task-actions">
          <button class="hud-btn hud-btn-accent" data-task-action="validate-epi">Validar Paramentação NR-6</button>
        </div>
      </div>`;
  }

  /* 2. Interpretação e cálculo da Ordem de Produção */
  function order(sim, hotspot) {
    const ord = window.SimLab.scenario.order;
    const rowsHtml = ord.bom
      .map((item) => {
        const val = sim.opInputs[item.id] !== undefined ? sim.opInputs[item.id] : "";
        return `
          <div style="display:grid;grid-template-columns:1fr 85px;gap:8px;align-items:center;font-size:12px;">
            <div><strong>${item.code}</strong> — ${item.name} <span style="color:var(--text-dim);">(${item.perUnit} ${item.unit}/pç)</span></div>
            <input type="number" min="0" placeholder="Qtd total" value="${val}" data-op-input="${item.id}" style="padding:5px;background:#090d14;border:1px solid rgba(148,163,184,0.35);color:#f8fafc;border-radius:3px;font-family:Consolas,monospace;" />
          </div>`;
      })
      .join("");

    return `
      <div class="task-card ${sim.opReleased ? "done" : ""}" data-task-card="${hotspot.id}">
        <div class="task-card-header">
          <span>📄 2. Ordem de Produção ${ord.code}</span>
          <span class="status-chip">${sim.opReleased ? `ACURÁCIA OP: ${sim.opCalcAccuracy}%` : "PCP"}</span>
        </div>
        <div class="summary-box">
          Produto: <strong>${ord.partCode} — ${ord.partName}</strong><br/>
          Lote Planejado: <strong>${ord.targetQty} peças</strong> (Lotes de transferência de ${ord.batchSize} pçs).<br/>
          Calcule a <strong>quantidade total necessária</strong> para o lote completo:
        </div>
        <div style="display:flex;flex-direction:column;gap:7px;margin:6px 0;">${rowsHtml}</div>
        <div class="task-actions">
          <button class="hud-btn hud-btn-accent" data-task-action="release-op">
            ${sim.opReleased ? "✓ OP Liberada para Separação" : "Conferir Cálculo & Liberar OP"}
          </button>
        </div>
      </div>`;
  }

  /* 3. Separação & Kitting no Almoxarifado com distratores */
  function kitting(sim, hotspot) {
    const mats = window.SimLab.scenario.materials;
    const listHtml = mats
      .map((m) => {
        const picked = Boolean(sim.kitPicked[m.id]);
        return `
          <label style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;background:rgba(15,23,42,0.65);border:1px solid ${
            picked ? "var(--accent-cyan)" : "rgba(148,163,184,0.22)"
          };border-radius:3px;cursor:pointer;font-size:12px;">
            <span><input type="checkbox" data-task-action="toggle-mat" data-id="${m.id}" ${picked ? "checked" : ""} /> <kbd>${m.address}</kbd> <strong>${m.code}</strong> — ${m.name}</span>
          </label>`;
      })
      .join("");

    return `
      <div class="task-card ${sim.kitBatchesReady >= 2 ? "done" : ""}" data-task-card="${hotspot.id}">
        <div class="task-card-header">
          <span>📦 3. Separação &amp; Montagem de Kits (Lote 10 pçs/kit)</span>
          <span class="status-chip">KITS PRONTOS: ${sim.kitBatchesReady} | ACURÁCIA: ${sim.kitAccuracy}%</span>
        </div>
        <div style="font-size:12px;color:var(--text-dim);">
          Marque os <strong>4 itens corretos</strong> da BOM (Chapa SAE 1020 + Parafuso M8 + Arruela M8 + Porca M8). Evite bitola M6, alumínio ou caixa sem etiqueta!
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;margin:6px 0;">${listHtml}</div>
        <div class="task-actions">
          <button class="hud-btn hud-btn-accent" data-task-action="assemble-kit">Montar +2 Kits de Produção (20 pçs)</button>
        </div>
      </div>`;
  }

  /* 4. Abastecimento e monitoramento da linha em tempo real */
  function supply(sim, hotspot) {
    const target = window.SimLab.scenario.order.targetQty;
    const pct = Math.round((sim.producedQty / target) * 100);
    const statusText =
      sim.producedQty >= target
        ? "LOTE FINALIZADO (40/40)"
        : sim.lineStopped
        ? `PARADA: ${sim.stopReason}`
        : sim.lineRunning
        ? "PRODUZINDO EM RITMO NORMAL"
        : "AGUARDANDO ABASTECIMENTO";

    return `
      <div class="task-card ${sim.producedQty >= target ? "done" : ""}" data-task-card="${hotspot.id}">
        <div class="task-card-header">
          <span>🏭 4. Linha A — Abastecimento &amp; Apontamento</span>
          <span class="status-chip" id="liveLineChip">${statusText}</span>
        </div>
        <div class="summary-box" id="liveSupplySummary">
          • Kits disponíveis no carrinho: <strong>${sim.kitBatchesReady} kits</strong> (10 pçs/kit)<br/>
          • Buffer Posto 01 (Estampagem): <strong>${sim.buffers.p1.toFixed(1)} pçs</strong><br/>
          • Buffer Posto 02 (Submontagem M8): <strong>${sim.buffers.p2.toFixed(1)} pçs</strong><br/>
          • Produção Apontada: <strong>${Math.floor(sim.producedQty)} / ${target} pçs (${pct}%)</strong>
        </div>
        <div class="task-actions">
          <button class="hud-btn hud-btn-accent" data-task-action="feed-line" ${sim.kitBatchesReady <= 0 ? "disabled style='opacity:0.45'" : ""}>
            ⚡ Abastecer Postos (+1 Kit = +10 pçs)
          </button>
          <button class="hud-btn" data-task-action="toggle-speed">
            ⏩ Velocidade: ${sim.lineSpeed}x
          </button>
        </div>
      </div>`;
  }

  function updateLiveSupplyWidgets() {
    const sim = window.SimLab.Engine.S();
    const target = window.SimLab.scenario.order.targetQty;
    const pct = Math.round((sim.producedQty / target) * 100);
    const chip = document.getElementById("liveLineChip");
    const box = document.getElementById("liveSupplySummary");
    if (chip) {
      chip.textContent =
        sim.producedQty >= target
          ? "LOTE FINALIZADO (40/40)"
          : sim.lineStopped
          ? `PARADA: ${sim.stopReason}`
          : sim.lineRunning
          ? "PRODUZINDO EM RITMO NORMAL"
          : "AGUARDANDO ABASTECIMENTO";
    }
    if (box) {
      box.innerHTML = `
        • Kits disponíveis no carrinho: <strong>${sim.kitBatchesReady} kits</strong> (10 pçs/kit)<br/>
        • Buffer Posto 01 (Estampagem): <strong>${sim.buffers.p1.toFixed(1)} pçs</strong><br/>
        • Buffer Posto 02 (Submontagem M8): <strong>${sim.buffers.p2.toFixed(1)} pçs</strong><br/>
        • Produção Apontada: <strong>${Math.floor(sim.producedQty)} / ${target} pçs (${pct}%)</strong>`;
    }
  }

  /* 5. Inspeção de Qualidade por Amostragem */
  function quality(sim, hotspot) {
    const samples = window.SimLab.scenario.qualitySamples;
    const rows = samples
      .map((smp) => {
        const dec = sim.qualityDecisions[smp.id] || "";
        return `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 8px;background:rgba(15,23,42,0.65);border:1px solid rgba(148,163,184,0.22);border-radius:3px;font-size:12px;">
            <div>
              <strong>${smp.code}</strong>: Furo <strong>${smp.holeMm.toFixed(2)} mm</strong> | Dobra <strong>${smp.angleDeg.toFixed(1)}°</strong>
            </div>
            <div style="display:flex;gap:4px;">
              <button class="hud-btn ${dec === "ok" ? "hud-btn-accent" : ""}" data-task-action="qual-dec" data-id="${smp.id}" data-val="ok">Aprovar</button>
              <button class="hud-btn ${dec === "nc" ? "hud-btn-danger" : ""}" data-task-action="qual-dec" data-id="${smp.id}" data-val="nc">Segregar</button>
            </div>
          </div>`;
      })
      .join("");

    return `
      <div class="task-card ${sim.qualityValidated ? "done" : ""}" data-task-card="${hotspot.id}">
        <div class="task-card-header">
          <span>🔍 5. Inspeção Dimensional por Amostragem</span>
          <span class="status-chip">${sim.qualityValidated ? `QUALIDADE: ${sim.qualityScore}%` : "METROLOGIA"}</span>
        </div>
        <div class="summary-box">
          Especificação do Desenho Técnico:<br/>
          • Diâmetro do Furo: <strong>10,00 mm ± 0,20 mm</strong> (9,80 a 10,20 mm)<br/>
          • Ângulo de Dobra: <strong>90,0° ± 1,0°</strong> (89,0° a 91,0°)
        </div>
        <div style="display:flex;flex-direction:column;gap:5px;margin:6px 0;">${rows}</div>
        <div class="task-actions">
          <button class="hud-btn hud-btn-accent" data-task-action="validate-quality">Concluir Disposição do Lote</button>
        </div>
      </div>`;
  }

  /* 6. Segregação de Resíduos CONAMA 275 */
  function waste(sim, hotspot) {
    const sc = window.SimLab.scenario;
    const rows = sc.wastes
      .map((w) => {
        const chosen = sim.wasteChoices[w.id] || "";
        const opts = sc.conamaColors
          .map((c) => `<option value="${c.id}" ${chosen === c.id ? "selected" : ""}>${c.label}</option>`)
          .join("");
        return `
          <div style="display:grid;grid-template-columns:1fr 145px;gap:8px;align-items:center;font-size:12px;">
            <span>${w.name}</span>
            <select data-waste-select="${w.id}" style="padding:5px;background:#090d14;border:1px solid rgba(148,163,184,0.35);color:#f8fafc;border-radius:3px;">
              <option value="">Selecionar cor...</option>
              ${opts}
            </select>
          </div>`;
      })
      .join("");

    return `
      <div class="task-card ${sim.wasteValidated ? "done" : ""}" data-task-card="${hotspot.id}">
        <div class="task-card-header">
          <span>♻️ 6. Segregação Ambiental — Resolução CONAMA 275</span>
          <span class="status-chip">${sim.wasteValidated ? `CONAMA: ${sim.wasteScore}%` : "AMBIENTAL"}</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px;margin:6px 0;">${rows}</div>
        <div class="task-actions">
          <button class="hud-btn hud-btn-accent" data-task-action="validate-waste">Registrar Descarte Seletivo</button>
        </div>
      </div>`;
  }

  /* 7. Pareto Gerado Pelas Paradas Reais do Aluno + Ishikawa + 5W2H */
  function kaizen(sim, hotspot) {
    const pareto = window.SimLab.Engine.getParetoData();
    const topCause = pareto[0] ? pareto[0].cause : "";

    const barsHtml = pareto
      .map(
        (p) => `
        <div style="margin-bottom:6px;">
          <div style="display:flex;justify-content:space-between;font-size:11px;">
            <span>${p.cause} (${p.count}x)</span>
            <strong style="font-family:Consolas,monospace;color:var(--accent-amber);">${p.minutes.toFixed(1)} min (${p.pct}% | acum. ${p.cumPct}%)</strong>
          </div>
          <div class="kpi-track"><div class="kpi-fill fill-fluxo" style="width:${p.pct}%"></div></div>
        </div>`
      )
      .join("");

    const causeOptions = pareto
      .map(
        (p) =>
          `<option value="${p.cause}" ${sim.kaizenChoices.paretoCause === p.cause ? "selected" : ""}>${p.cause}</option>`
      )
      .join("");

    return `
      <div class="task-card ${sim.kaizenCompleted ? "done" : ""}" data-task-card="${hotspot.id}">
        <div class="task-card-header">
          <span>📈 7. Pareto Real do Turno, Ishikawa &amp; 5W2H</span>
          <span class="status-chip">${sim.kaizenCompleted ? "FECHAMENTO OK" : "ANÁLISE REAL"}</span>
        </div>
        <div class="summary-box">
          <strong>Diagrama de Pareto (gerado a partir das paradas reais do seu turno):</strong>
          <div style="margin-top:8px;">${barsHtml}</div>
        </div>
        <div class="form-group">
          <label>1. Qual foi a principal causa vital de parada no seu turno?</label>
          <select id="selKzPareto" style="padding:6px;background:#090d14;border:1px solid rgba(148,163,184,0.35);color:#f8fafc;border-radius:3px;">
            <option value="">Selecione a maior barra do Pareto...</option>
            ${causeOptions}
          </select>
        </div>
        <div class="form-group">
          <label>2. Classificação Ishikawa (6M) para bloqueio:</label>
          <select id="selKzIshikawa" style="padding:6px;background:#090d14;border:1px solid rgba(148,163,184,0.35);color:#f8fafc;border-radius:3px;">
            <option value="">Selecione o fator 6M...</option>
            <option value="metodo" ${sim.kaizenChoices.ishikawaM === "metodo" ? "selected" : ""}>Método / Fluxo de Abastecimento Kanban</option>
            <option value="material" ${sim.kaizenChoices.ishikawaM === "material" ? "selected" : ""}>Material / Conferência de Kitting</option>
            <option value="maquina" ${sim.kaizenChoices.ishikawaM === "maquina" ? "selected" : ""}>Máquina / Manutenção Preventiva</option>
          </select>
        </div>
        <div class="task-actions">
          <button class="hud-btn hud-btn-accent" data-task-action="finish-kaizen" data-top="${topCause}">
            ${sim.kaizenCompleted ? "✓ Plano 5W2H Gravado na Prancheta" : "Aprovar Plano 5W2H & Encerrar Turno"}
          </button>
        </div>
      </div>`;
  }

  /* ===== DELEGAÇÃO DE EVENTOS DAS TAREFAS ===== */
  function bindEvents() {
    const body = document.getElementById("sectorBody");
    if (!body) return;

    body.addEventListener("change", (e) => {
      const sim = window.SimLab.Engine.S();
      const opInp = e.target.closest("[data-op-input]");
      if (opInp) {
        sim.opInputs[opInp.getAttribute("data-op-input")] = parseFloat(opInp.value) || 0;
        window.SimLab.State.save();
        return;
      }
      const wasteSel = e.target.closest("[data-waste-select]");
      if (wasteSel) {
        sim.wasteChoices[wasteSel.getAttribute("data-waste-select")] = wasteSel.value;
        window.SimLab.State.save();
      }
    });

    body.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-task-action]");
      if (!btn || btn.disabled) return;
      const action = btn.getAttribute("data-task-action");
      const sc = window.SimLab.scenario;
      const st = window.SimLab.State.get();
      const sim = window.SimLab.Engine.S();

      if (action === "resolve-occ") {
        window.SimLab.Engine.resolveOccurrence(parseInt(btn.getAttribute("data-idx"), 10));
        return;
      }

      if (action === "toggle-epi") {
        const id = btn.getAttribute("data-id");
        st.equippedEpis[id] = !st.equippedEpis[id];
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        if (window.SimLab.App) window.SimLab.App.refreshHud();
        return;
      }

      if (action === "validate-epi") {
        let hits = 0;
        let wrong = 0;
        sc.epis.forEach((epi) => {
          const eq = Boolean(st.equippedEpis[epi.id]);
          if (epi.required && eq) hits++;
          if (!epi.required && eq) wrong++;
        });
        const totalReq = sc.epis.filter((x) => x.required).length;
        sim.epiScore = Math.max(0, Math.round(((hits - wrong) / totalReq) * 100));
        sim.epiValidated = true;
        sim.epiFeedback =
          wrong > 0 || hits < totalReq
            ? `Atenção: ${hits}/${totalReq} EPIs corretos e ${wrong} distrator(es) selecionado(s). SST calculada em ${sim.epiScore}%.`
            : "Paramentação 100% conforme para estamparia e manuseio de chapas!";
        window.SimLab.Engine.advanceStage(1);
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        if (window.SimLab.App) {
          window.SimLab.App.showMissionToast("VESTIÁRIO VALIDADO", `Conformidade SST: ${sim.epiScore}%`);
          window.SimLab.App.refreshHud();
        }
        return;
      }

      if (action === "release-op") {
        const ord = sc.order;
        let accurateCount = 0;
        ord.bom.forEach((b) => {
          const expected = b.perUnit * ord.targetQty;
          const given = Number(sim.opInputs[b.id] || 0);
          if (given === expected) accurateCount++;
        });
        sim.opCalcAccuracy = Math.round((accurateCount / ord.bom.length) * 100);
        sim.opReleased = true;
        window.SimLab.Engine.advanceStage(2);
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        if (window.SimLab.App) {
          window.SimLab.App.showMissionToast("OP LIBERADA", `Acuracidade do cálculo PCP: ${sim.opCalcAccuracy}%`);
          window.SimLab.App.refreshHud();
        }
        return;
      }

      if (action === "toggle-mat") {
        const id = btn.getAttribute("data-id");
        sim.kitPicked[id] = !sim.kitPicked[id];
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        return;
      }

      if (action === "assemble-kit") {
        const validMats = sc.materials.filter((m) => m.valid);
        const invalidMats = sc.materials.filter((m) => !m.valid);
        const rightPicked = validMats.filter((m) => sim.kitPicked[m.id]).length;
        const wrongPicked = invalidMats.filter((m) => sim.kitPicked[m.id]).length;

        if (rightPicked === 0 && wrongPicked === 0) {
          alert("Selecione os itens nas prateleiras antes de montar o kit.");
          return;
        }

        const acc = Math.max(0, Math.round(((rightPicked - wrongPicked) / validMats.length) * 100));
        sim.kitAccuracy = sim.kitBatchesReady === 0 ? acc : Math.round((sim.kitAccuracy + acc) / 2);
        if (wrongPicked > 0 || rightPicked < validMats.length) {
          sim.kitHasWrongComponent = true;
        }
        sim.kitBatchesReady += 2;
        window.SimLab.Engine.advanceStage(3);
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        if (window.SimLab.App) {
          window.SimLab.App.showMissionToast("KITS SEPARADOS", `+2 Kits prontos • Acuracidade: ${sim.kitAccuracy}%`);
          window.SimLab.App.refreshHud();
        }
        return;
      }

      if (action === "feed-line") {
        if (sim.kitBatchesReady <= 0) return;
        sim.kitBatchesReady -= 1;
        sim.kitBatchesSupplied += 1;

        if (sim.kitHasWrongComponent) {
          sim.kitHasWrongComponent = false;
          sim.shiftMinutes += 9;
          window.SimLab.Engine.recordStop(
            "Componente incorreto no kit (Parafuso M6 / Item sem etiqueta)",
            "Acuracidade Almoxarifado",
            9
          );
          if (window.SimLab.App) {
            window.SimLab.App.showMissionToast("⚠️ RETRABALHO DE KIT", "Item errado detectado no posto (+9 min parada).");
          }
        }

        sim.buffers.p1 += 10;
        sim.buffers.p2 += 10;
        sim.lineRunning = true;
        sim.lineStopped = false;
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        if (window.SimLab.App) window.SimLab.App.refreshHud();
        return;
      }

      if (action === "toggle-speed") {
        sim.lineSpeed = sim.lineSpeed === 1.0 ? 2.5 : 1.0;
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        return;
      }

      if (action === "qual-dec") {
        sim.qualityDecisions[btn.getAttribute("data-id")] = btn.getAttribute("data-val");
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        return;
      }

      if (action === "validate-quality") {
        const samples = sc.qualitySamples;
        let correct = 0;
        samples.forEach((s) => {
          const d = sim.qualityDecisions[s.id];
          if ((s.ok && d === "ok") || (!s.ok && d === "nc")) correct++;
        });
        sim.qualityScore = Math.round((correct / samples.length) * 100);
        sim.qualityValidated = true;
        window.SimLab.Engine.advanceStage(5);
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        if (window.SimLab.App) {
          window.SimLab.App.showMissionToast("INSPEÇÃO CONCLUÍDA", `Assertividade de Qualidade: ${sim.qualityScore}%`);
          window.SimLab.App.refreshHud();
        }
        return;
      }

      if (action === "validate-waste") {
        let correct = 0;
        sc.wastes.forEach((w) => {
          if (sim.wasteChoices[w.id] === w.correctColor) correct++;
        });
        sim.wasteScore = Math.round((correct / sc.wastes.length) * 100);
        sim.wasteValidated = true;
        window.SimLab.Engine.advanceStage(6);
        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        if (window.SimLab.App) {
          window.SimLab.App.showMissionToast("CONAMA 275 REGISTRADA", `Conformidade Ambiental: ${sim.wasteScore}%`);
          window.SimLab.App.refreshHud();
        }
        return;
      }

      if (action === "finish-kaizen") {
        const chosenPareto = document.getElementById("selKzPareto").value;
        const chosenM = document.getElementById("selKzIshikawa").value;
        const topCause = btn.getAttribute("data-top");
        if (!chosenPareto || !chosenM) {
          alert("Selecione a maior causa no Pareto real e a categoria Ishikawa (6M).");
          return;
        }
        if (chosenPareto !== topCause) {
          alert(`Observe o gráfico gerado pelo seu turno: a barra de maior impacto é "${topCause}".`);
          return;
        }
        sim.kaizenChoices = { paretoCause: chosenPareto, ishikawaM: chosenM, plan5w2h: true };
        sim.kaizenCompleted = true;

        const kpis = window.SimLab.Engine.computeKpis();
        const summaryNote = `[FECHAMENTO OP-2026-041] Gargalo Real: ${chosenPareto} | Disp: ${kpis.oee}% | SST: ${kpis.sst}% | Fluxo: ${kpis.fluxo}%`;
        if (!st.fieldNotes.includes(summaryNote)) {
          st.fieldNotes = (st.fieldNotes ? st.fieldNotes + "\n\n" : "") + summaryNote;
        }

        window.SimLab.State.save();
        window.SimLab.Labs.renderSectorPanel();
        if (window.SimLab.App) {
          window.SimLab.App.showMissionToast("🏆 TURNO CONCLUÍDO", "Relatório real salvo na Prancheta e Painel Docente!");
          window.SimLab.App.refreshHud();
        }
      }
    });
  }

  document.addEventListener("DOMContentLoaded", bindEvents);

  window.SimLab.Tasks = {
    occurrenceBanner,
    epiSelect,
    order,
    kitting,
    supply,
    updateLiveSupplyWidgets,
    quality,
    waste,
    kaizen
  };
})();