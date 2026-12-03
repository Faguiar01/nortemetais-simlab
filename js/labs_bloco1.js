/* ==========================================================================
   NorteMetais SimLab 4.0 — Laboratórios Interativos do Bloco 1 (Enc. 1 a 4)
   ========================================================================== */

window.SimLab = window.SimLab || {};

window.SimLab.Labs = (function () {
  var activeTab = {};

  function renderBuildingLab(buildingId, container, hooks) {
    if (!container) return;
    hooks = hooks || {};

    if (buildingId === "portaria") renderPortaria(container, hooks);
    else if (buildingId === "galpao") renderGalpao(container, hooks);
    else if (buildingId === "almoxarifado") renderAlmoxarifado(container, hooks);
    else if (buildingId === "kaizen") renderKaizen(container, hooks);
    else {
      container.innerHTML =
        '<div class="lab-card"><p>Este módulo pertence às próximas entregas do SimLab 4.0.</p></div>';
    }
  }

  function tabButton(labId, tabKey, label, unlocked, current) {
    var cls = "lab-tab-btn" + (current === tabKey ? " active" : "") + (!unlocked ? " locked" : "");
    return '<button type="button" class="' + cls + '" data-lab="' + labId + '" data-tab="' + tabKey + '">' +
      (!unlocked ? "🔒 " : "") + label + "</button>";
  }

  /* ========================================================================
     1. PORTARIA & CENTRAL SST (NR-6 + CONAMA 275)
     ======================================================================== */
  function renderPortaria(container, hooks) {
    var st = window.SimLab.State.get();
    var p = st.progress;
    var enc2Unlocked = window.SimLab.State.isEncounterUnlocked(2);
    var tab = activeTab.portaria || "epi";
    if (tab === "waste" && !enc2Unlocked) tab = "epi";
    activeTab.portaria = tab;

    var html =
      '<div class="lab-tabs">' +
      tabButton("portaria", "epi", "🦺 Vestiário NR-6 (EPIs)", true, tab) +
      tabButton("portaria", "waste", "♻️ Coleta Seletiva (CONAMA 275)", enc2Unlocked, tab) +
      "</div>";

    if (tab === "epi") {
      var epiCards = window.SimLab.DATA.epis.map(function (item) {
        var isSel = (p.selectedEpis || []).indexOf(item.id) !== -1;
        return (
          '<button type="button" class="epi-card' + (isSel ? " selected" : "") + (!item.required && isSel ? " danger" : "") + '" data-epi="' + item.id + '">' +
          '<div class="epi-icon">' + item.icon + "</div>" +
          '<div class="epi-info">' +
          '<div class="epi-title">' + item.name + ' <span class="badge-norm">' + item.norm + "</span></div>" +
          '<div class="epi-desc">' + item.desc + "</div>" +
          "</div>" +
          '<div class="epi-check">' + (isSel ? "✔" : "+") + "</div>" +
          "</button>"
        );
      }).join("");

      html +=
        '<div class="lab-grid-2">' +
        '<div class="lab-card avatar-stage">' +
        '<h4>Prontidão do Operador</h4>' +
        '<div class="avatar-preview-box">' + window.SimLab.State.renderAvatarSVG() + "</div>" +
        '<div class="status-pill ' + (p.epiReady ? "ok" : "warn") + '">' +
        (p.epiReady ? "✅ Liberado para o Chão de Fábrica (NR-6 OK)" : "⏳ Selecione os 5 EPIs obrigatórios (sem adornos)") +
        "</div>" +
        "</div>" +
        '<div class="lab-card">' +
        '<h4>Armário de EPIs — Encontro 1</h4>' +
        '<p class="lab-hint">Atenção: adornos metálicos como relógios são proibidos pela NR-12 perto de máquinas rotativas.</p>' +
        '<div class="epi-list">' + epiCards + "</div>" +
        '<div class="lab-actions">' +
        '<button type="button" class="btn-primary" id="btnValidateEpi">Validar Check-in SST (NR-6)</button>' +
        "</div>" +
        "</div>" +
        "</div>";
    } else {
      var wasteRows = window.SimLab.DATA.wastes.map(function (w) {
        var chosen = (p.wasteAssignments || {})[w.id] || "";
        var binBtns = window.SimLab.DATA.wasteBins.map(function (bin) {
          var isAct = chosen === bin.id;
          return (
            '<button type="button" class="waste-bin-btn' + (isAct ? " selected" : "") + '" data-waste="' + w.id + '" data-bin="' + bin.id + '" style="--bin-color:' + bin.color + '">' +
            '<span class="bin-dot" style="background:' + bin.color + '"></span>' + bin.label +
            "</button>"
          );
        }).join("");
        return (
          '<div class="waste-row">' +
          '<div class="waste-label"><span>' + w.icon + "</span> <strong>" + w.item + "</strong></div>" +
          '<div class="waste-bins">' + binBtns + "</div>" +
          "</div>"
        );
      }).join("");

      html +=
        '<div class="lab-card">' +
        '<h4>Ilha de Coleta Seletiva — Resolução CONAMA 275 (Encontro 2)</h4>' +
        '<p class="lab-hint">Direcione cada resíduo gerado nas linhas da NorteMetais para o coletor de cor regulamentar.</p>' +
        wasteRows +
        '<div class="lab-actions">' +
        '<button type="button" class="btn-primary" id="btnValidateWaste">Auditar Descarte Ambiental</button>' +
        (p.wasteCompleted ? '<span class="status-pill ok">✅ Triagem CONAMA 275 aprovada!</span>' : "") +
        "</div>" +
        "</div>";
    }

    container.innerHTML = html;

    bindLabTabs(container, "portaria", function () { renderPortaria(container, hooks); }, hooks);

    container.querySelectorAll("[data-epi]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-epi");
        var list = p.selectedEpis || [];
        var idx = list.indexOf(id);
        if (idx === -1) list.push(id);
        else list.splice(idx, 1);
        p.selectedEpis = list;
        if (id === "relogio" && idx === -1 && hooks.toast) {
          hooks.toast("Atenção NR-12: relógios e adornos oferecem risco de agarramento!", "warn");
        }
        window.SimLab.State.save();
        renderPortaria(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    });

    var btnValEpi = container.querySelector("#btnValidateEpi");
    if (btnValEpi) {
      btnValEpi.addEventListener("click", function () {
        var sel = p.selectedEpis || [];
        if (sel.indexOf("relogio") !== -1) {
          if (hooks.toast) hooks.toast("Reprovado! Retire o Relógio/Adornos antes de entrar na fábrica (NR-12).", "error");
          return;
        }
        var requiredIds = window.SimLab.DATA.epis.filter(function (e) { return e.required; }).map(function (e) { return e.id; });
        var missing = requiredIds.filter(function (id) { return sel.indexOf(id) === -1; });
        if (missing.length > 0) {
          if (hooks.toast) hooks.toast("Ainda faltam " + missing.length + " EPI(s) obrigatório(s) para o check-in.", "warn");
          return;
        }
        p.epiReady = true;
        window.SimLab.State.save();
        if (hooks.toast) hooks.toast("Check-in NR-6 aprovado! SST aumentou e o Galpão está seguro.", "success");
        renderPortaria(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    }

    container.querySelectorAll("[data-waste]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var wid = btn.getAttribute("data-waste");
        var bid = btn.getAttribute("data-bin");
        p.wasteAssignments = p.wasteAssignments || {};
        p.wasteAssignments[wid] = bid;
        window.SimLab.State.save();
        renderPortaria(container, hooks);
      });
    });

    var btnValWaste = container.querySelector("#btnValidateWaste");
    if (btnValWaste) {
      btnValWaste.addEventListener("click", function () {
        var wrongs = [];
        window.SimLab.DATA.wastes.forEach(function (w) {
          if ((p.wasteAssignments || {})[w.id] !== w.correctBin) {
            wrongs.push(w.tip);
          }
        });
        if (wrongs.length > 0) {
          if (hooks.toast) hooks.toast("Ajuste o descarte: " + wrongs[0], "warn");
          return;
        }
        p.wasteCompleted = true;
        window.SimLab.State.save();
        if (hooks.toast) hooks.toast("Descarte CONAMA 275 100% correto! +12% em SST/Meio Ambiente.", "success");
        renderPortaria(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    }
  }

  /* ========================================================================
     2. GALPÃO DE PRODUÇÃO (Diagnóstico, NR-12, 5S, Ergonomia NR-17)
     ======================================================================== */
  function renderGalpao(container, hooks) {
    var st = window.SimLab.State.get();
    var p = st.progress;
    var enc2 = window.SimLab.State.isEncounterUnlocked(2);
    var enc3 = window.SimLab.State.isEncounterUnlocked(3);

    var tab = activeTab.galpao || "diag";
    if (tab === "nr12" && !enc2) tab = "diag";
    if ((tab === "5s" || tab === "ergo") && !enc3) tab = "diag";
    activeTab.galpao = tab;

    var epiBanner = !p.epiReady
      ? '<div class="lab-alert-banner">⚠️ <strong>Sem EPI completo (NR-6):</strong> passe na Portaria SST antes de operar ou intervir nas máquinas. <button type="button" class="btn-mini" id="btnGoPortaria">Ir à Portaria</button></div>'
      : "";

    var html =
      epiBanner +
      '<div class="lab-tabs">' +
      tabButton("galpao", "diag", "📋 Diagnóstico Linhas", true, tab) +
      tabButton("galpao", "nr12", "🛑 Prensa NR-12", enc2, tab) +
      tabButton("galpao", "5s", "🧹 Programa 5S", enc3, tab) +
      tabButton("galpao", "ergo", "🪑 Ergonomia NR-17", enc3, tab) +
      "</div>";

    if (tab === "diag") {
      var rows = window.SimLab.DATA.stoppageRecords.map(function (r) {
        return (
          "<tr>" +
          "<td><strong>" + r.line + "</strong></td>" +
          "<td>" + r.machine + "</td>" +
          "<td>" + r.cause + "</td>" +
          "<td>" + r.freq + "x</td>" +
          "<td><strong>" + r.minutes + " min</strong></td>" +
          "</tr>"
        );
      }).join("");

      html +=
        '<div class="lab-card">' +
        '<h4>Apontamento Real de Paradas da Semana — Linhas A, B e C (Encontro 1)</h4>' +
        '<p class="lab-hint">Total parado na semana: <strong>450 minutos (7,5 horas)</strong>. Analise os sintomas e registre o diagnóstico da squad.</p>' +
        '<div class="table-wrap"><table class="lab-table"><thead><tr><th>Linha</th><th>Equipamento</th><th>Sintoma / Causa</th><th>Freq.</th><th>Tempo</th></tr></thead><tbody>' +
        rows +
        "</tbody></table></div>" +
        '<div class="lab-actions">' +
        '<button type="button" class="btn-primary" id="btnConfirmDiag">' + (p.diagCompleted ? "✅ Diagnóstico Registrado" : "Registrar Diagnóstico do Turno") + "</button>" +
        '<button type="button" class="btn-secondary" id="btnExportCsvGalpao">📥 Exportar Paradas (.CSV)</button>' +
        "</div>" +
        "</div>";
    } else if (tab === "nr12") {
      var checked = p.nr12Fixed ? "checked" : "";
      html +=
        '<div class="lab-card">' +
        '<h4>Adequação NR-12 — Prensa Excêntrica 01 (Linha A • Encontro 2)</h4>' +
        '<p class="lab-hint">A Prensa 01 está operando sem proteção na zona de prensagem. Ative os 3 dispositivos obrigatórios da NR-12:</p>' +
        '<div class="nr12-panel ' + (p.nr12Fixed ? "safe" : "unsafe") + '">' +
        '<div class="nr12-status">' + (p.nr12Fixed ? "🟢 PRENSA ADEQUADA À NR-12 • OPERAÇÃO SEGURA" : "🔴 RISCO GRAVE DE ESMAGAMENTO • NR-12 PENDENTE") + "</div>" +
        '<label class="check-card"><input type="checkbox" class="nr12-chk" ' + checked + '> <span><strong>1. Cortina de Luz Óptica:</strong> interrompe o golpe imediatamente se a mão invadir a zona de risco.</span></label>' +
        '<label class="check-card"><input type="checkbox" class="nr12-chk" ' + checked + '> <span><strong>2. Botão de Emergência (Cogumelo):</strong> parada imediata com retenção mecânica e fácil alcance.</span></label>' +
        '<label class="check-card"><input type="checkbox" class="nr12-chk" ' + checked + '> <span><strong>3. Comando Bimanual Sincronizado:</strong> exige as duas mãos fora da área de prensagem para acionar.</span></label>' +
        "</div>" +
        '<div class="lab-actions">' +
        '<button type="button" class="btn-primary" id="btnSaveNr12">' + (p.nr12Fixed ? "✅ NR-12 Validada" : "Validar Proteções NR-12") + "</button>" +
        "</div>" +
        "</div>";
    } else if (tab === "5s") {
      var applied = p.fiveSApplied || [];
      var cards = window.SimLab.DATA.fiveSItems.map(function (item) {
        var done = applied.indexOf(item.id) !== -1;
        return (
          '<div class="fives-card' + (done ? " done" : "") + '">' +
          '<div class="fives-icon">' + item.icon + "</div>" +
          '<div class="fives-body">' +
          '<div class="fives-title">' + item.sense + "</div>" +
          '<div class="fives-desc">' + item.desc + "</div>" +
          "</div>" +
          '<button type="button" class="' + (done ? "btn-ok" : "btn-primary") + '" data-5s="' + item.id + '">' +
          (done ? "✅ Aplicado" : "Aplicar") +
          "</button>" +
          "</div>"
        );
      }).join("");

      html +=
        '<div class="lab-card">' +
        '<h4>Programa 5S no Galpão (' + applied.length + '/5 Sensos Aplicados • Encontro 3)</h4>' +
        '<p class="lab-hint">Aplique os 5 sensos para eliminar os 58 min/semana perdidos procurando ferramentas e reduzir riscos de queda.</p>' +
        '<div class="fives-list">' + cards + "</div>" +
        "</div>";
    } else if (tab === "ergo") {
      var hVal = p.ergoHeight || 72;
      var idealH = hVal >= 90 && hVal <= 102;
      var postureColor = idealH ? "#10b981" : "#ef4444";
      var postureLabel = hVal < 90
        ? "Coluna curvada (bancada muito baixa — risco lombar!)"
        : (hVal > 102 ? "Ombros elevados (bancada alta demais — fadiga cervical!)" : "Postura neutra ideal (NR-17: cotovelos a ~90°)");

      html +=
        '<div class="lab-grid-2">' +
        '<div class="lab-card">' +
        '<h4>Simulador de Bancada NR-17 (Linha C)</h4>' +
        '<div class="ergo-viz">' +
        '<svg viewBox="0 0 220 150" width="100%" height="145">' +
        '<rect x="10" y="130" width="200" height="10" rx="3" fill="#cbd5e1"/>' +
        (p.ergoMat ? '<rect x="35" y="124" width="65" height="6" rx="3" fill="#0ea5e9"/>' : "") +
        /* Bancada cuja altura responde ao slider */
        '<rect x="112" y="' + (130 - (hVal - 40)) + '" width="82" height="8" rx="2" fill="#475569"/>' +
        '<rect x="120" y="' + (138 - (hVal - 40)) + '" width="8" height="' + (hVal - 48) + '" fill="#64748b"/>' +
        '<rect x="178" y="' + (138 - (hVal - 40)) + '" width="8" height="' + (hVal - 48) + '" fill="#64748b"/>' +
        /* Operador simplificado */
        '<circle cx="68" cy="' + (hVal < 90 ? 52 : 42) + '" r="11" fill="#d99b6c"/>' +
        '<line x1="68" y1="' + (hVal < 90 ? 63 : 53) + '" x2="' + (hVal < 90 ? 80 : 68) + '" y2="92" stroke="' + postureColor + '" stroke-width="8" stroke-linecap="round"/>' +
        '<line x1="' + (hVal < 90 ? 78 : 68) + '" y1="70" x2="128" y2="' + (126 - (hVal - 40)) + '" stroke="#1d4ed8" stroke-width="6" stroke-linecap="round"/>' +
        '<line x1="' + (hVal < 90 ? 80 : 68) + '" y1="92" x2="64" y2="125" stroke="#334155" stroke-width="7" stroke-linecap="round"/>' +
        '<line x1="' + (hVal < 90 ? 80 : 68) + '" y1="92" x2="78" y2="125" stroke="#334155" stroke-width="7" stroke-linecap="round"/>' +
        "</svg>" +
        "</div>" +
        '<div class="status-pill ' + (idealH && p.ergoMat ? "ok" : "warn") + '">' + postureLabel + "</div>" +
        "</div>" +
        '<div class="lab-card">' +
        '<h4>Ajustes da Bancada de Montagem 03</h4>' +
        '<label class="range-label">Altura da Bancada: <strong id="ergoValTxt">' + hVal + ' cm</strong> (Meta NR-17: 90 a 102 cm)</label>' +
        '<input type="range" id="ergoSlider" min="70" max="115" value="' + hVal + '" class="lab-range">' +
        '<label class="check-card" style="margin-top:12px;"><input type="checkbox" id="ergoMatChk" ' + (p.ergoMat ? "checked" : "") + '> <span>Instalar <strong>Tapete Antifadiga</strong> e apoio alternado para pés</span></label>' +
        '<div class="lab-actions">' +
        '<button type="button" class="btn-primary" id="btnSaveErgo">' + (p.ergoFixed ? "✅ Ergonomia NR-17 Aprovada" : "Validar Ajuste NR-17") + "</button>" +
        "</div>" +
        "</div>" +
        "</div>";
    }

    container.innerHTML = html;

    bindLabTabs(container, "galpao", function () { renderGalpao(container, hooks); }, hooks);

    var btnGoPortaria = container.querySelector("#btnGoPortaria");
    if (btnGoPortaria && hooks.switchBuilding) {
      btnGoPortaria.addEventListener("click", function () { hooks.switchBuilding("portaria"); });
    }

    var btnDiag = container.querySelector("#btnConfirmDiag");
    if (btnDiag) {
      btnDiag.addEventListener("click", function () {
        p.diagCompleted = true;
        window.SimLab.State.save();
        if (hooks.toast) hooks.toast("Diagnóstico das 3 linhas registrado! Agora vocês conhecem as dores da planta.", "success");
        renderGalpao(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    }

    var btnCsv = container.querySelector("#btnExportCsvGalpao");
    if (btnCsv) {
      btnCsv.addEventListener("click", function () {
        window.SimLab.State.exportStoppagesCSV();
        if (hooks.toast) hooks.toast("Arquivo .CSV de paradas baixado!", "success");
      });
    }

    var btnNr12 = container.querySelector("#btnSaveNr12");
    if (btnNr12) {
      btnNr12.addEventListener("click", function () {
        if (!p.epiReady) {
          if (hooks.toast) hooks.toast("Equipe os EPIs na Portaria antes de intervir na Prensa 01!", "warn");
          return;
        }
        var chks = container.querySelectorAll(".nr12-chk");
        var allOk = true;
        chks.forEach(function (c) { if (!c.checked) allOk = false; });
        if (!allOk) {
          if (hooks.toast) hooks.toast("Ative os 3 dispositivos de proteção NR-12 antes de validar.", "warn");
          return;
        }
        p.nr12Fixed = true;
        window.SimLab.State.save();
        if (hooks.toast) hooks.toast("Prensa 01 adequada à NR-12! +14% SST e +3% OEE.", "success");
        renderGalpao(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    }

    container.querySelectorAll("[data-5s]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (!p.epiReady) {
          if (hooks.toast) hooks.toast("Equipe os EPIs na Portaria antes de realizar o 5S no Galpão!", "warn");
          return;
        }
        var id = btn.getAttribute("data-5s");
        p.fiveSApplied = p.fiveSApplied || [];
        if (p.fiveSApplied.indexOf(id) === -1) {
          p.fiveSApplied.push(id);
          if (p.fiveSApplied.length >= 5) {
            p.fiveSCompleted = true;
            if (hooks.toast) hooks.toast("Programa 5S 100% concluído no Galpão! Veja as faixas verdes no mapa.", "success");
          } else {
            if (hooks.toast) hooks.toast("Senso aplicado! KPIs atualizados em tempo real.", "success");
          }
          window.SimLab.State.save();
          renderGalpao(container, hooks);
          if (hooks.onStateChange) hooks.onStateChange();
        }
      });
    });

    var slider = container.querySelector("#ergoSlider");
    if (slider) {
      slider.addEventListener("input", function () {
        p.ergoHeight = parseInt(slider.value, 10);
        window.SimLab.State.save();
        renderGalpao(container, hooks);
      });
    }

    var matChk = container.querySelector("#ergoMatChk");
    if (matChk) {
      matChk.addEventListener("change", function () {
        p.ergoMat = matChk.checked;
        window.SimLab.State.save();
        renderGalpao(container, hooks);
      });
    }

    var btnErgo = container.querySelector("#btnSaveErgo");
    if (btnErgo) {
      btnErgo.addEventListener("click", function () {
        var h = p.ergoHeight || 72;
        if (h < 90 || h > 102) {
          if (hooks.toast) hooks.toast("Ajuste a bancada entre 90 cm e 102 cm para postura neutra NR-17.", "warn");
          return;
        }
        if (!p.ergoMat) {
          if (hooks.toast) hooks.toast("Instale também o Tapete Antifadiga para trabalho em pé.", "warn");
          return;
        }
        p.ergoFixed = true;
        window.SimLab.State.save();
        if (hooks.toast) hooks.toast("Ergonomia NR-17 aprovada! Fadiga reduzida na Linha C.", "success");
        renderGalpao(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    }
  }

  /* ========================================================================
     3. ALMOXARIFADO & LOGÍSTICA (Endereçamento + Layout Celular / Espaguete)
     ======================================================================== */
  function renderAlmoxarifado(container, hooks) {
    var st = window.SimLab.State.get();
    var p = st.progress;

    container.innerHTML =
      '<div class="lab-grid-2">' +
      '<div class="lab-card">' +
      '<h4>1. Endereçamento & Supermercado Kanban</h4>' +
      '<p class="lab-hint">O Torno CNC 02 parou <strong>118 minutos</strong> na semana por atraso na entrega de matéria-prima.</p>' +
      '<div class="shelf-box ' + (p.almoxZoneOrganized ? "ok" : "") + '">' +
      '<div>📦 <strong>Chapas Aço 1020</strong> → ' + (p.almoxZoneOrganized ? '<span class="tag-ok">Rua A • Prateleira 01 • Kanban Verde</span>' : '<span class="tag-bad">Sem endereço fixo</span>') + "</div>" +
      '<div>🔩 <strong>Barras Cilíndricas CNC</strong> → ' + (p.almoxZoneOrganized ? '<span class="tag-ok">Rua A • Prateleira 02 • FIFO Ativo</span>' : '<span class="tag-bad">Misturado com sucata</span>') + "</div>" +
      '<div>🧰 <strong>Fixadores & Embalagens</strong> → ' + (p.almoxZoneOrganized ? '<span class="tag-ok">Rua B • Ponto de Pedido 20%</span>' : '<span class="tag-bad">Ruptura frequente</span>') + "</div>" +
      "</div>" +
      '<div class="lab-actions">' +
      '<button type="button" class="btn-primary" id="btnOrgAlmox">' + (p.almoxZoneOrganized ? "✅ Estoque Endereçado & FIFO" : "Endereçar Estoque + Ativar Kanban") + "</button>" +
      "</div>" +
      "</div>" +
      '<div class="lab-card">' +
      '<h4>2. Reorganização de Layout (Diagrama Espaguete)</h4>' +
      '<p class="lab-hint">Compare os dois layouts internos e escolha a solução enxuta para reduzir desperdício de movimentação:</p>' +
      '<div class="layout-choices">' +
      '<div class="layout-opt ' + (!p.layoutFixed ? "selected-bad" : "") + '">' +
      '<strong>❌ Layout Funcional Atual</strong>' +
      '<span>185 metros/turno • 4 cruzamentos de fluxo • Atrasos constantes</span>' +
      "</div>" +
      '<div class="layout-opt ' + (p.layoutFixed ? "selected-ok" : "") + '">' +
      '<strong>✅ Layout Celular em U + Rota Padrão</strong>' +
      '<span>62 metros/turno (-66% distância) • Abastecimento sincronizado</span>' +
      "</div>" +
      "</div>" +
      '<div class="lab-actions">' +
      '<button type="button" class="btn-primary" id="btnApplyLayout">' + (p.layoutFixed ? "✅ Layout Celular Aplicado" : "Aplicar Layout Celular (-66% fluxo)") + "</button>" +
      '<button type="button" class="btn-secondary" id="btnShowSpaghetti">🍝 Ver no Mapa 2.5D</button>' +
      "</div>" +
      "</div>" +
      "</div>";

    var btnOrg = container.querySelector("#btnOrgAlmox");
    if (btnOrg) {
      btnOrg.addEventListener("click", function () {
        p.almoxZoneOrganized = true;
        window.SimLab.State.save();
        if (hooks.toast) hooks.toast("Almoxarifado endereçado com Kanban! Fluxo +15%.", "success");
        renderAlmoxarifado(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    }

    var btnLay = container.querySelector("#btnApplyLayout");
    if (btnLay) {
      btnLay.addEventListener("click", function () {
        if (!p.almoxZoneOrganized) {
          if (hooks.toast) hooks.toast("Primeiro organize o endereçamento e Kanban do estoque (Etapa 1).", "warn");
          return;
        }
        p.layoutOptimized = true;
        p.layoutFixed = true;
        window.SimLab.State.save();
        if (hooks.toast) hooks.toast("Layout Celular implantado! Desperdício caiu de 185m para 62m/turno.", "success");
        renderAlmoxarifado(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    }

    var btnSpag = container.querySelector("#btnShowSpaghetti");
    if (btnSpag && hooks.showSpaghettiOnMap) {
      btnSpag.addEventListener("click", function () {
        hooks.showSpaghettiOnMap();
      });
    }
  }

  /* ========================================================================
     4. SALA KAIZEN & QUALIDADE (Pareto SVG + Ishikawa 6M + Plano 5W2H)
     ======================================================================== */
  function renderKaizen(container, hooks) {
    var st = window.SimLab.State.get();
    var p = st.progress;
    var tab = activeTab.kaizen || "pareto";
    activeTab.kaizen = tab;

    var html =
      '<div class="lab-tabs">' +
      tabButton("kaizen", "pareto", "📊 Gráfico de Pareto (80/20)", true, tab) +
      tabButton("kaizen", "ishikawa", "🐟 Ishikawa (6M) & Plano 5W2H", true, tab) +
      "</div>";

    if (tab === "pareto") {
      var sorted = window.SimLab.DATA.stoppageRecords.slice().sort(function (a, b) { return b.minutes - a.minutes; });
      var totalMin = sorted.reduce(function (acc, r) { return acc + r.minutes; }, 0);
      var svgChart = buildParetoSVG(sorted, totalMin);

      var optionsHtml = sorted.map(function (r) {
        var pct = ((r.minutes / totalMin) * 100).toFixed(1);
        var isSel = p.paretoChoice === r.id;
        return (
          '<button type="button" class="pareto-opt' + (isSel ? " selected" : "") + '" data-pareto="' + r.id + '">' +
          "<strong>" + r.id + "</strong> — " + r.cause + " <span>(" + r.minutes + " min • " + pct + "%)</span>" +
          "</button>"
        );
      }).join("");

      html +=
        '<div class="lab-card">' +
        '<h4>Análise de Pareto das Paradas — Encontro 4</h4>' +
        '<p class="lab-hint">As duas primeiras causas (Setup + Falta de Matéria-Prima) somam <strong>58,4%</strong> de todo o tempo perdido.</p>' +
        '<div class="pareto-chart-box">' + svgChart + "</div>" +
        '<p class="lab-hint" style="margin-top:10px;"><strong>Desafio Pareto:</strong> Selecione abaixo o gargalo nº 1 que deve ser priorizado no Kaizen:</p>' +
        '<div class="pareto-options">' + optionsHtml + "</div>" +
        '<div class="lab-actions">' +
        '<button type="button" class="btn-secondary" id="btnExportCsvKaizen">📥 Exportar .CSV para validar no Excel</button>' +
        (p.paretoSolved ? '<span class="status-pill ok">✅ Gargalo nº 1 identificado (Setup — 145 min)!</span>' : "") +
        "</div>" +
        "</div>";
    } else {
      var kp = p.kaizenPlan || { what: "", why: "", who: "", when: "", how: "" };
      html +=
        '<div class="lab-grid-2">' +
        '<div class="lab-card">' +
        '<h4>1. Espinha de Peixe — Classificação 6M</h4>' +
        '<p class="lab-hint">Associe as 3 maiores causas ao seu "M" correto no Diagrama de Ishikawa:</p>' +
        '<div class="m6-row">' +
        '<label>1) Troca de Ferramental sem padrão (145 min):</label>' +
        '<select id="m6_1" class="lab-select">' +
        '<option value="">Selecione...</option>' +
        '<option value="Método"' + (p.ishikawaSolved ? " selected" : "") + '>Método</option>' +
        '<option value="Medição">Medição</option>' +
        '<option value="Meio Ambiente">Meio Ambiente</option>' +
        "</select></div>" +
        '<div class="m6-row">' +
        '<label>2) Atraso na matéria-prima do Almoxarifado (118 min):</label>' +
        '<select id="m6_2" class="lab-select">' +
        '<option value="">Selecione...</option>' +
        '<option value="Mão de Obra">Mão de Obra</option>' +
        '<option value="Material"' + (p.ishikawaSolved ? " selected" : "") + '>Material</option>' +
        '<option value="Máquina">Máquina</option>' +
        "</select></div>" +
        '<div class="m6-row">' +
        '<label>3) Superaquecimento / Falha de Sensor (74 min):</label>' +
        '<select id="m6_3" class="lab-select">' +
        '<option value="">Selecione...</option>' +
        '<option value="Material">Material</option>' +
        '<option value="Máquina"' + (p.ishikawaSolved ? " selected" : "") + '>Máquina</option>' +
        '<option value="Método">Método</option>' +
        "</select></div>" +
        '<div class="lab-actions">' +
        '<button type="button" class="btn-secondary" id="btnCheck6M">' + (p.ishikawaSolved ? "✅ 6M Validado" : "Validar Ishikawa 6M") + "</button>" +
        "</div>" +
        "</div>" +
        '<div class="lab-card">' +
        '<h4>2. Plano de Ação Kaizen (5W2H)</h4>' +
        '<p class="lab-hint">Construa a proposta da squad para atacar o Setup e elevar o OEE da NorteMetais:</p>' +
        '<div class="form-5w2h">' +
        '<input type="text" id="k_what" placeholder="O quê (What)? Ex.: Implantar kit de setup rápido (SMED) na Prensa 01" value="' + escapeAttr(kp.what) + '">' +
        '<input type="text" id="k_why" placeholder="Por quê (Why)? Ex.: Reduzir os 145 min/semana de parada de setup" value="' + escapeAttr(kp.why) + '">' +
        '<input type="text" id="k_who" placeholder="Quem (Who)? Ex.: Operadores da Linha A + Equipe de Manutenção" value="' + escapeAttr(kp.who) + '">' +
        '<input type="text" id="k_when" placeholder="Quando (When)? Ex.: Próximas 2 semanas" value="' + escapeAttr(kp.when) + '">' +
        '<input type="text" id="k_how" placeholder="Como (How)? Ex.: Padronizar chaves no quadro 5S e pré-aquecer matrizes" value="' + escapeAttr(kp.how) + '">' +
        "</div>" +
        '<div class="lab-actions">' +
        '<button type="button" class="btn-primary" id="btnApproveKaizen">' + (p.kaizenSolved ? "🏆 Plano Kaizen Aprovado!" : "Aprovar Plano Kaizen 5W2H") + "</button>" +
        "</div>" +
        "</div>" +
        "</div>";
    }

    container.innerHTML = html;

    bindLabTabs(container, "kaizen", function () { renderKaizen(container, hooks); }, hooks);

    container.querySelectorAll("[data-pareto]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = btn.getAttribute("data-pareto");
        p.paretoChoice = id;
        if (id === "P01") {
          p.paretoSolved = true;
          window.SimLab.State.save();
          if (hooks.toast) hooks.toast("Exato! Setup na Prensa 01 (145 min / 32,2%) é o gargalo nº 1.", "success");
        } else {
          if (hooks.toast) hooks.toast("Observe a maior barra à esquerda do Gráfico de Pareto e tente novamente!", "warn");
        }
        renderKaizen(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    });

    var btnCsv = container.querySelector("#btnExportCsvKaizen");
    if (btnCsv) {
      btnCsv.addEventListener("click", function () {
        window.SimLab.State.exportStoppagesCSV();
        if (hooks.toast) hooks.toast("Arquivo .CSV baixado para conferência no Excel!", "success");
      });
    }

    var btn6M = container.querySelector("#btnCheck6M");
    if (btn6M) {
      btn6M.addEventListener("click", function () {
        var v1 = container.querySelector("#m6_1").value;
        var v2 = container.querySelector("#m6_2").value;
        var v3 = container.querySelector("#m6_3").value;
        if (v1 === "Método" && v2 === "Material" && v3 === "Máquina") {
          p.ishikawaSolved = true;
          window.SimLab.State.save();
          if (hooks.toast) hooks.toast("Ishikawa 6M validado! Agora finalize o Plano 5W2H.", "success");
          renderKaizen(container, hooks);
          if (hooks.onStateChange) hooks.onStateChange();
        } else {
          if (hooks.toast) hooks.toast("Revise a classificação 6M (dica: Setup = Método, Estoque = Material, Sensor = Máquina).", "warn");
        }
      });
    }

    var btnKaizen = container.querySelector("#btnApproveKaizen");
    if (btnKaizen) {
      btnKaizen.addEventListener("click", function () {
        if (!p.ishikawaSolved) {
          if (hooks.toast) hooks.toast("Valide primeiro a classificação Ishikawa (6M) ao lado!", "warn");
          return;
        }
        var plan = {
          what: (container.querySelector("#k_what").value || "").trim(),
          why: (container.querySelector("#k_why").value || "").trim(),
          who: (container.querySelector("#k_who").value || "").trim(),
          when: (container.querySelector("#k_when").value || "").trim(),
          how: (container.querySelector("#k_how").value || "").trim()
        };
        if (plan.what.length < 4 || plan.why.length < 4 || plan.who.length < 2 || plan.when.length < 2 || plan.how.length < 4) {
          if (hooks.toast) hooks.toast("Preencha todos os 5 campos do Plano 5W2H com a proposta da squad.", "warn");
          return;
        }
        p.kaizenPlan = plan;
        p.kaizenSolved = true;
        window.SimLab.State.save();
        if (hooks.toast) hooks.toast("🏆 Parabéns! Plano Kaizen aprovado e Bloco 1 da NorteMetais concluído!", "success");
        renderKaizen(container, hooks);
        if (hooks.onStateChange) hooks.onStateChange();
      });
    }
  }

  function buildParetoSVG(sorted, totalMin) {
    var W = 540, H = 190, padL = 36, padR = 36, padT = 18, padB = 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var maxBar = sorted[0].minutes;
    var colW = plotW / sorted.length;

    var bars = "";
    var pts = [];
    var cum = 0;

    sorted.forEach(function (r, i) {
      cum += r.minutes;
      var pctCum = cum / totalMin;
      var bh = (r.minutes / maxBar) * plotH;
      var bx = padL + i * colW + 10;
      var bw = Math.max(22, colW - 20);
      var by = padT + plotH - bh;
      var cx = bx + bw * 0.5;
      var cy = padT + plotH - pctCum * plotH;
      pts.push(cx.toFixed(1) + "," + cy.toFixed(1));

      bars +=
        '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="4" fill="' + (i < 2 ? "#2563eb" : "#94a3b8") + '"/>' +
        '<text x="' + cx + '" y="' + (by - 4) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#0f172a">' + r.minutes + 'm</text>' +
        '<text x="' + cx + '" y="' + (H - 12) + '" text-anchor="middle" font-size="10.5" font-weight="600" fill="#334155">' + r.id + "</text>";
    });

    var y80 = padT + plotH * 0.2;
    return (
      '<svg viewBox="0 0 ' + W + " " + H + '" width="100%" style="max-height:200px;display:block;">' +
      '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="#cbd5e1" stroke-width="1.5"/>' +
      '<line x1="' + padL + '" y1="' + y80 + '" x2="' + (W - padR) + '" y2="' + y80 + '" stroke="#f59e0b" stroke-dasharray="5,4" stroke-width="1.2"/>' +
      '<text x="' + (W - padR + 4) + '" y="' + (y80 + 3) + '" font-size="9.5" font-weight="700" fill="#d97706">80%</text>' +
      bars +
      '<polyline fill="none" stroke="#ef4444" stroke-width="2.4" points="' + pts.join(" ") + '"/>' +
      pts.map(function (p) {
        var xy = p.split(",");
        return '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="3.5" fill="#ef4444" stroke="#fff" stroke-width="1.2"/>';
      }).join("") +
      "</svg>"
    );
  }

  function bindLabTabs(container, labId, rerenderFn, hooks) {
    container.querySelectorAll(".lab-tab-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (btn.classList.contains("locked")) {
          if (hooks.toast) hooks.toast("Desbloqueie o próximo Encontro na Prancheta com o código do instrutor.", "warn");
          return;
        }
        activeTab[labId] = btn.getAttribute("data-tab");
        rerenderFn();
      });
    });
  }

  function escapeAttr(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  return {
    renderBuildingLab: renderBuildingLab
  };
})();