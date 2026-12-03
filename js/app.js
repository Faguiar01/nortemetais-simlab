/* ==========================================================================
   NorteMetais SimLab 4.0 — Controlador Geral da Aplicação (HUD, Modais, Prancheta)
   ========================================================================== */

window.SimLab = window.SimLab || {};

window.SimLab.App = (function () {
  var openModalId = null;

  function boot() {
    window.SimLab.State.load();
    injectFallbackStylesIfNeeded();
    ensureShellAndModals();
    bindGlobalUI();

    var canvas = document.getElementById("parkCanvas") || document.querySelector("canvas");
    if (canvas && window.SimLab.ParkIso) {
      window.SimLab.ParkIso.init(canvas, {
        onEnterBuilding: handleEnterBuilding,
        isModalOpen: function () { return !!openModalId; }
      });
    }

    refreshUI();

    /* Abre o criador de perfil/avatar na primeira visita */
    if (!window.SimLab.State.get().profileReady) {
      openProfileModal();
    }
  }

  /* Garante que o simulador funcione 100% mesmo se algum ID variar no index.html */
  function ensureShellAndModals() {
    if (!document.getElementById("parkCanvas") && !document.querySelector("canvas")) {
      document.body.innerHTML =
        '<div class="sim-shell">' +
        '  <header class="sim-topbar">' +
        '    <div class="sim-brand">' +
        '      <button type="button" id="btnProfile" class="avatar-chip" title="Editar Perfil e Avatar">' +
        '        <span id="hudAvatarMini" class="avatar-mini"></span>' +
        '        <span><strong id="hudUserName">Aprendiz</strong><small id="hudSquad">Squad Alfa</small></span>' +
        '      </button>' +
        '      <div class="brand-title"><span>NorteMetais</span> <strong>SimLab 4.0</strong></div>' +
        '    </div>' +
        '    <div class="sim-kpis">' +
        '      <div class="kpi-pill"><span>OEE</span><strong id="kpiOee">52%</strong></div>' +
        '      <div class="kpi-pill"><span>SST / 5S</span><strong id="kpiSst">28%</strong></div>' +
        '      <div class="kpi-pill"><span>Fluxo</span><strong id="kpiFlow">40%</strong></div>' +
        '    </div>' +
        '    <div class="sim-actions">' +
        '      <select id="encounterSelect" class="hud-select" title="Encontro Ativo"></select>' +
        '      <button type="button" id="btnClipboard" class="btn-hud primary">📋 Prancheta <span id="hudMissionCount" class="pill-count">0/4</span></button>' +
        '      <button type="button" id="btnSpaghetti" class="btn-hud">🍝 Espaguete</button>' +
        '      <button type="button" id="btnAlerts" class="btn-hud active">🚨 Alertas</button>' +
        '      <button type="button" id="btnTeacher" class="btn-hud">🎓 Docente</button>' +
        '    </div>' +
        '  </header>' +
        '  <main class="sim-stage">' +
        '    <canvas id="parkCanvas"></canvas>' +
        '    <div id="buildingDock" class="building-dock"></div>' +
        '  </main>' +
        '</div>';
    }

    ensureModal("labModal", "labModalTitle", "labModalSubtitle", "labModalBody", "modal-lg");
    ensureModal("clipboardModal", "clipboardTitle", "clipboardSub", "clipboardBody", "modal-lg");
    ensureModal("profileModal", "profileTitle", "profileSub", "profileBody", "modal-md");
    ensureModal("teacherModal", "teacherTitle", "teacherSub", "teacherBody", "modal-md");

    if (!document.getElementById("toastContainer")) {
      var tc = document.createElement("div");
      tc.id = "toastContainer";
      tc.className = "toast-container";
      document.body.appendChild(tc);
    }

    if (!document.getElementById("importJsonInput")) {
      var inp = document.createElement("input");
      inp.type = "file";
      inp.id = "importJsonInput";
      inp.accept = ".json,application/json";
      inp.style.display = "none";
      document.body.appendChild(inp);
    }
  }

  function ensureModal(id, titleId, subId, bodyId, sizeCls) {
    if (document.getElementById(id)) return;
    var wrap = document.createElement("div");
    wrap.id = id;
    wrap.className = "sim-modal-backdrop hidden";
    wrap.innerHTML =
      '<div class="sim-modal ' + sizeCls + '">' +
      '  <div class="sim-modal-header">' +
      '    <div><h3 id="' + titleId + '"></h3><p id="' + subId + '"></p></div>' +
      '    <button type="button" class="sim-modal-close" data-close-modal="' + id + '">✕</button>' +
      '  </div>' +
      '  <div class="sim-modal-body" id="' + bodyId + '"></div>' +
      '</div>';
    document.body.appendChild(wrap);
  }

  function byIds(ids) {
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) return el;
    }
    return null;
  }

  function bindGlobalUI() {
    var btnClip = byIds(["btnClipboard", "btnPrancheta", "openClipboardBtn"]);
    if (btnClip) btnClip.addEventListener("click", openClipboardModal);

    var btnProf = byIds(["btnProfile", "btnAvatar", "openProfileBtn"]);
    if (btnProf) btnProf.addEventListener("click", openProfileModal);

    var btnTeach = byIds(["btnTeacher", "btnDocente", "openTeacherBtn"]);
    if (btnTeach) btnTeach.addEventListener("click", openTeacherModal);

    var btnSpag = byIds(["btnSpaghetti", "toggleSpaghetti"]);
    if (btnSpag) {
      btnSpag.addEventListener("click", function () {
        var st = window.SimLab.State.get();
        st.overlays.spaghetti = !st.overlays.spaghetti;
        window.SimLab.State.save();
        refreshUI();
        toast(st.overlays.spaghetti ? "Camada Diagrama Espaguete ativada!" : "Diagrama Espaguete ocultado.", "info");
      });
    }

    var btnAlrt = byIds(["btnAlerts", "toggleAlerts"]);
    if (btnAlrt) {
      btnAlrt.addEventListener("click", function () {
        var st = window.SimLab.State.get();
        st.overlays.alerts = !st.overlays.alerts;
        window.SimLab.State.save();
        refreshUI();
      });
    }

    var encSel = byIds(["encounterSelect", "selectEncounter"]);
    if (encSel) {
      encSel.addEventListener("change", function () {
        var val = parseInt(encSel.value, 10);
        if (window.SimLab.State.isEncounterUnlocked(val)) {
          window.SimLab.State.get().currentEncounter = val;
          window.SimLab.State.save();
          refreshUI();
        }
      });
    }

    var importInput = document.getElementById("importJsonInput");
    if (importInput) {
      importInput.addEventListener("change", function (ev) {
        var file = ev.target.files && ev.target.files[0];
        if (!file) return;
        window.SimLab.State.importJSONFile(file, function (ok, msg) {
          toast(msg, ok ? "success" : "error");
          if (ok) {
            refreshUI();
            if (openModalId === "clipboardModal") renderClipboardContent();
          }
        });
        importInput.value = "";
      });
    }

    /* Fechar modais por botão X, clique fora ou ESC */
    document.addEventListener("click", function (ev) {
      var closeId = ev.target && ev.target.getAttribute && ev.target.getAttribute("data-close-modal");
      if (closeId) {
        closeModal(closeId);
        return;
      }
      if (ev.target && ev.target.classList && ev.target.classList.contains("sim-modal-backdrop")) {
        closeModal(ev.target.id);
      }
    });

    window.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && openModalId) {
        closeModal(openModalId);
      }
    });
  }

  function openModal(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("hidden");
    el.style.display = "flex";
    openModalId = id;
  }

  function closeModal(id) {
    var el = document.getElementById(id || openModalId);
    if (el) {
      el.classList.add("hidden");
      el.style.display = "none";
    }
    openModalId = null;
  }

  function handleEnterBuilding(building) {
    if (!building.available) {
      toast(building.name + ": previsto para as próximas entregas modulares do SimLab.", "info");
      return;
    }
    if (!window.SimLab.ParkIso.isBuildingAccessible(building)) {
      toast("Libere o Encontro " + building.minEncounter + " na Prancheta para entrar em " + building.name + ".", "warn");
      openClipboardModal();
      return;
    }
    openLabModal(building.id);
  }

  function openLabModal(buildingId) {
    var b = window.SimLab.DATA.buildings.find(function (item) { return item.id === buildingId; });
    if (!b) return;

    var titleEl = byIds(["labModalTitle", "labTitle"]);
    var subEl = byIds(["labModalSubtitle", "labSubtitle"]);
    var bodyEl = byIds(["labModalBody", "labBody"]);
    if (titleEl) titleEl.textContent = b.icon + " " + b.name;
    if (subEl) subEl.textContent = b.subtitle || b.desc;

    window.SimLab.Labs.renderBuildingLab(b.id, bodyEl, {
      toast: toast,
      onStateChange: refreshUI,
      switchBuilding: function (nextId) {
        openLabModal(nextId);
      },
      showSpaghettiOnMap: function () {
        window.SimLab.State.get().overlays.spaghetti = true;
        window.SimLab.State.save();
        refreshUI();
        closeModal("labModal");
        toast("Observe o Diagrama Espaguete atualizado sobre o Parque 2.5D!", "info");
      }
    });
    openModal("labModal");
  }

  /* ========================================================================
     PRANCHETA HÍBRIDA DO ENCONTRO
     ======================================================================== */
  function openClipboardModal() {
    renderClipboardContent();
    openModal("clipboardModal");
  }

  function renderClipboardContent() {
    var st = window.SimLab.State.get();
    var enc = window.SimLab.DATA.encounters.find(function (e) { return e.id === st.currentEncounter; }) || window.SimLab.DATA.encounters[0];
    var prog = window.SimLab.State.getEncounterProgress(enc.id);
    var pct = prog.total ? Math.round((prog.done / prog.total) * 100) : 0;

    var titleEl = byIds(["clipboardTitle"]);
    var subEl = byIds(["clipboardSub"]);
    var bodyEl = byIds(["clipboardBody"]);
    if (titleEl) titleEl.textContent = "📋 Prancheta — " + enc.shortLabel + ": " + enc.title;
    if (subEl) subEl.textContent = enc.theme + " • Código: " + enc.code;
    if (!bodyEl) return;

    var offlineHtml = enc.offlineTasks.map(function (t) {
      var chk = !!st.offlineChecks[t.id];
      var note = st.offlineNotes[t.id] || "";
      return (
        '<div class="clip-task' + (chk ? " done" : "") + '">' +
        '<label class="clip-check-row"><input type="checkbox" data-off-chk="' + t.id + '" ' + (chk ? "checked" : "") + '> <strong>' + t.title + "</strong></label>" +
        '<p class="clip-desc">' + t.desc + "</p>" +
        '<textarea class="clip-note" rows="2" data-off-note="' + t.id + '" placeholder="' + t.placeholder + '">' + escapeHtml(note) + "</textarea>" +
        "</div>"
      );
    }).join("");

    var simHtml = enc.simTasks.map(function (t) {
      var done = !!st.progress[t.checkKey];
      return (
        '<div class="clip-sim-row' + (done ? " done" : "") + '">' +
        '<span>' + (done ? "✅" : "⏳") + " " + t.label + "</span>" +
        '<span class="status-pill ' + (done ? "ok" : "warn") + '">' + (done ? "Concluída" : "Pendente") + "</span>" +
        "</div>"
      );
    }).join("");

    var trailHtml = window.SimLab.DATA.encounters.map(function (e) {
      var unl = window.SimLab.State.isEncounterUnlocked(e.id);
      var act = e.id === st.currentEncounter;
      return (
        '<button type="button" class="trail-pill' + (act ? " active" : "") + (unl ? "" : " locked") + '" data-jump-enc="' + e.id + '">' +
        (unl ? "🔓 " : "🔒 ") + e.shortLabel +
        "</button>"
      );
    }).join("");

    bodyEl.innerHTML =
      '<div class="trail-bar">' + trailHtml + "</div>" +
      '<div class="progress-wrap"><div class="progress-bar" style="width:' + pct + '%"></div><span>' + prog.done + "/" + prog.total + " missões concluídas (" + pct + "%)</span></div>" +
      '<div class="lab-grid-2">' +
      '<div class="lab-card"><h4>📝 Fora do SimLab (Sala / Caderno)</h4>' + (offlineHtml || "<p>Sem tarefas offline.</p>") + "</div>" +
      '<div class="lab-card"><h4>🏭 Dentro do SimLab (Validação Automática)</h4>' + (simHtml || "<p>Módulo futuro.</p>") +
      '<hr class="lab-sep"/>' +
      '<h4>🔑 Desbloquear Próximo Encontro</h4>' +
      '<div class="unlock-row">' +
      '<input type="text" id="unlockCodeInput" placeholder="Ex.: E02-SST, E03-5S, E04-KAIZEN">' +
      '<button type="button" class="btn-primary" id="btnUnlockCode">Liberar</button>' +
      "</div>" +
      '<div class="lab-actions" style="margin-top:14px;">' +
      '<button type="button" class="btn-secondary" id="btnClipCsv">📥 Paradas (.CSV)</button>' +
      '<button type="button" class="btn-secondary" id="btnClipExport">💾 Salvar Turno (.JSON)</button>' +
      '<button type="button" class="btn-secondary" id="btnClipImport">📂 Carregar (.JSON)</button>' +
      "</div>" +
      "</div>" +
      "</div>";

    bodyEl.querySelectorAll("[data-jump-enc]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var id = parseInt(btn.getAttribute("data-jump-enc"), 10);
        if (!window.SimLab.State.isEncounterUnlocked(id)) {
          toast("Digite o código do instrutor abaixo para desbloquear este encontro.", "warn");
          return;
        }
        st.currentEncounter = id;
        window.SimLab.State.save();
        refreshUI();
        renderClipboardContent();
      });
    });

    bodyEl.querySelectorAll("[data-off-chk]").forEach(function (chk) {
      chk.addEventListener("change", function () {
        st.offlineChecks[chk.getAttribute("data-off-chk")] = chk.checked;
        window.SimLab.State.save();
        refreshUI();
        renderClipboardContent();
      });
    });

    bodyEl.querySelectorAll("[data-off-note]").forEach(function (ta) {
      ta.addEventListener("input", function () {
        st.offlineNotes[ta.getAttribute("data-off-note")] = ta.value;
        window.SimLab.State.save();
      });
    });

    var btnUnlock = bodyEl.querySelector("#btnUnlockCode");
    if (btnUnlock) {
      btnUnlock.addEventListener("click", function () {
        var code = (bodyEl.querySelector("#unlockCodeInput").value || "").trim();
        var res = window.SimLab.State.unlockByCode(code);
        toast(res.msg, res.ok ? "success" : "error");
        if (res.ok) {
          refreshUI();
          renderClipboardContent();
        }
      });
    }

    var bCsv = bodyEl.querySelector("#btnClipCsv");
    if (bCsv) bCsv.addEventListener("click", function () { window.SimLab.State.exportStoppagesCSV(); toast("CSV exportado!", "success"); });
    var bExp = bodyEl.querySelector("#btnClipExport");
    if (bExp) bExp.addEventListener("click", function () { window.SimLab.State.exportJSON(); toast("Turno salvo em .JSON!", "success"); });
    var bImp = bodyEl.querySelector("#btnClipImport");
    if (bImp) bImp.addEventListener("click", function () { document.getElementById("importJsonInput").click(); });
  }

  /* ========================================================================
     PERFIL & CRIADOR DE AVATAR
     ======================================================================== */
  function openProfileModal() {
    renderProfileContent();
    openModal("profileModal");
  }

  function renderProfileContent() {
    var st = window.SimLab.State.get();
    var opts = window.SimLab.DATA.avatarOptions;
    var titleEl = byIds(["profileTitle"]);
    var subEl = byIds(["profileSub"]);
    var bodyEl = byIds(["profileBody"]);
    if (titleEl) titleEl.textContent = "🧑‍🏭 Crachá & Avatar da Squad";
    if (subEl) subEl.textContent = "Personalize seu operador antes de entrar no Parque Industrial NorteMetais.";
    if (!bodyEl) return;

    function swatches(list, currentHex, attr) {
      return list.map(function (o) {
        return '<button type="button" class="swatch-btn' + (o.hex === currentHex ? " active" : "") + '" style="background:' + o.hex + '" title="' + o.label + '" data-' + attr + '="' + o.hex + '"></button>';
      }).join("");
    }

    function pills(list, currentId, attr) {
      return list.map(function (o) {
        return '<button type="button" class="opt-pill' + (o.id === currentId ? " active" : "") + '" data-' + attr + '="' + o.id + '">' + o.label + "</button>";
      }).join("");
    }

    bodyEl.innerHTML =
      '<div class="lab-grid-2">' +
      '<div class="lab-card avatar-stage">' +
      '<div class="avatar-preview-box">' + window.SimLab.State.renderAvatarSVG() + "</div>" +
      '<div class="badge-preview">' + escapeHtml(st.user.name) + " • " + escapeHtml(st.user.squad) + "</div>" +
      "</div>" +
      '<div class="lab-card">' +
      '<div class="form-5w2h">' +
      '<input type="text" id="inpUserName" placeholder="Seu Nome" value="' + escapeHtml(st.user.name) + '">' +
      '<input type="text" id="inpSquadName" placeholder="Nome da Squad (ex.: Squad Kaizen)" value="' + escapeHtml(st.user.squad) + '">' +
      '<input type="text" id="inpClassName" placeholder="Turma SENAI (ex.: APR-2026)" value="' + escapeHtml(st.user.className) + '">' +
      "</div>" +
      '<div class="av-group"><span>Tom de Pele</span><div class="swatch-row">' + swatches(opts.skins, st.avatar.skin, "skin") + "</div></div>" +
      '<div class="av-group"><span>Cabelo</span><div class="pill-row">' + pills(opts.hairStyles, st.avatar.hairStyle, "hairstyle") + "</div></div>" +
      '<div class="av-group"><span>Cor do Cabelo</span><div class="swatch-row">' + swatches(opts.hairColors, st.avatar.hairColor, "haircolor") + "</div></div>" +
      '<div class="av-group"><span>Uniforme</span><div class="swatch-row">' + swatches(opts.uniforms, st.avatar.uniform, "uniform") + "</div></div>" +
      '<div class="av-group"><span>Acessório</span><div class="pill-row">' + pills(opts.accessories, st.avatar.accessory, "acc") + "</div></div>" +
      '<div class="lab-actions"><button type="button" class="btn-primary" id="btnSaveProfile">Entrar no Parque Industrial →</button></div>' +
      "</div>" +
      "</div>";

    bodyEl.querySelectorAll("[data-skin]").forEach(function (b) { b.addEventListener("click", function () { st.avatar.skin = b.getAttribute("data-skin"); renderProfileContent(); }); });
    bodyEl.querySelectorAll("[data-hairstyle]").forEach(function (b) { b.addEventListener("click", function () { st.avatar.hairStyle = b.getAttribute("data-hairstyle"); renderProfileContent(); }); });
    bodyEl.querySelectorAll("[data-haircolor]").forEach(function (b) { b.addEventListener("click", function () { st.avatar.hairColor = b.getAttribute("data-haircolor"); renderProfileContent(); }); });
    bodyEl.querySelectorAll("[data-uniform]").forEach(function (b) { b.addEventListener("click", function () { st.avatar.uniform = b.getAttribute("data-uniform"); renderProfileContent(); }); });
    bodyEl.querySelectorAll("[data-acc]").forEach(function (b) { b.addEventListener("click", function () { st.avatar.accessory = b.getAttribute("data-acc"); renderProfileContent(); }); });

    var saveBtn = bodyEl.querySelector("#btnSaveProfile");
    if (saveBtn) {
      saveBtn.addEventListener("click", function () {
        st.user.name = (bodyEl.querySelector("#inpUserName").value || "Aprendiz").trim();
        st.user.squad = (bodyEl.querySelector("#inpSquadName").value || "Squad Alfa").trim();
        st.user.className = (bodyEl.querySelector("#inpClassName").value || "APR-2026").trim();
        st.profileReady = true;
        window.SimLab.State.save();
        refreshUI();
        closeModal("profileModal");
        toast("Bem-vindo(a), " + st.user.name + "! Comece pela Portaria SST para equipar seus EPIs.", "success");
      });
    }
  }

  /* ========================================================================
     PAINEL DOCENTE (PIN: SENAI)
     ======================================================================== */
  function openTeacherModal() {
    renderTeacherContent();
    openModal("teacherModal");
  }

  function renderTeacherContent() {
    var st = window.SimLab.State.get();
    var titleEl = byIds(["teacherTitle"]);
    var subEl = byIds(["teacherSub"]);
    var bodyEl = byIds(["teacherBody"]);
    if (titleEl) titleEl.textContent = "🎓 Painel Docente — Controle de Aula";
    if (subEl) subEl.textContent = "Gerenciamento de códigos de desbloqueio e ritmo da turma.";
    if (!bodyEl) return;

    if (!st.teacherUnlocked) {
      bodyEl.innerHTML =
        '<div class="lab-card">' +
        '<p class="lab-hint">Informe o PIN do Instrutor para acessar os códigos dos encontros (padrão: <strong>SENAI</strong>).</p>' +
        '<div class="unlock-row">' +
        '<input type="password" id="teacherPinInput" placeholder="PIN Docente">' +
        '<button type="button" class="btn-primary" id="btnUnlockTeacher">Entrar</button>' +
        "</div></div>";
      bodyEl.querySelector("#btnUnlockTeacher").addEventListener("click", function () {
        var pin = (bodyEl.querySelector("#teacherPinInput").value || "").trim().toUpperCase();
        if (pin === window.SimLab.DATA.teacherPin) {
          st.teacherUnlocked = true;
          window.SimLab.State.save();
          renderTeacherContent();
        } else {
          toast("PIN incorreto.", "error");
        }
      });
      return;
    }

    var rows = window.SimLab.DATA.encounters.filter(function (e) { return e.implemented; }).map(function (e) {
      var unl = window.SimLab.State.isEncounterUnlocked(e.id);
      var pr = window.SimLab.State.getEncounterProgress(e.id);
      return (
        "<tr>" +
        "<td><strong>" + e.shortLabel + "</strong></td>" +
        '<td><code>' + e.code + "</code></td>" +
        "<td>" + pr.done + "/" + pr.total + "</td>" +
        "<td>" + (unl ? "✅ Liberado" : '<button type="button" class="btn-mini" data-t-unlock="' + e.code + '">Liberar</button>') + "</td>" +
        "</tr>"
      );
    }).join("");

    bodyEl.innerHTML =
      '<div class="lab-card">' +
      '<h4>Códigos dos Encontros — Bloco 1</h4>' +
      '<div class="table-wrap"><table class="lab-table"><thead><tr><th>Encontro</th><th>Código</th><th>Progresso</th><th>Status</th></tr></thead><tbody>' +
      rows + "</tbody></table></div>" +
      '<div class="lab-actions">' +
      '<button type="button" class="btn-primary" id="btnTeacherAll">🔓 Liberar Todo o Bloco 1 (Enc. 1–4)</button>' +
      '<button type="button" class="btn-danger" id="btnTeacherReset">🗑️ Resetar Simulador</button>' +
      "</div>" +
      "</div>";

    bodyEl.querySelectorAll("[data-t-unlock]").forEach(function (b) {
      b.addEventListener("click", function () {
        window.SimLab.State.unlockByCode(b.getAttribute("data-t-unlock"));
        refreshUI();
        renderTeacherContent();
        toast("Encontro liberado pelo docente!", "success");
      });
    });

    bodyEl.querySelector("#btnTeacherAll").addEventListener("click", function () {
      window.SimLab.State.teacherUnlockAllBlock1();
      refreshUI();
      renderTeacherContent();
      toast("Todos os 4 encontros do Bloco 1 foram liberados!", "success");
    });

    bodyEl.querySelector("#btnTeacherReset").addEventListener("click", function () {
      if (confirm("Deseja realmente zerar todo o progresso desta máquina?")) {
        window.SimLab.State.resetAll();
        refreshUI();
        closeModal("teacherModal");
        openProfileModal();
        toast("Simulador resetado para um novo turno.", "info");
      }
    });
  }

  /* ========================================================================
     ATUALIZAÇÃO DO HUD, KPIs E BARRA DE PRÉDIOS
     ======================================================================== */
  function refreshUI() {
    var st = window.SimLab.State.get();
    var kpis = window.SimLab.State.getKPIs();
    var prog = window.SimLab.State.getEncounterProgress(st.currentEncounter);

    setText(["hudUserName", "userName"], st.user.name);
    setText(["hudSquad", "userSquad"], st.user.squad + " • " + st.user.className);
    setText(["kpiOee", "kpi-oee"], kpis.oee + "%");
    setText(["kpiSst", "kpi-sst"], kpis.sst + "%");
    setText(["kpiFlow", "kpi-flow"], kpis.flow + "%");
    setText(["hudMissionCount"], prog.done + "/" + prog.total);

    var avMini = byIds(["hudAvatarMini", "avatarMini"]);
    if (avMini) avMini.innerHTML = window.SimLab.State.renderAvatarSVG();

    var btnSpag = byIds(["btnSpaghetti", "toggleSpaghetti"]);
    if (btnSpag) btnSpag.classList.toggle("active", !!st.overlays.spaghetti);

    var btnAlrt = byIds(["btnAlerts", "toggleAlerts"]);
    if (btnAlrt) btnAlrt.classList.toggle("active", !!st.overlays.alerts);

    var encSel = byIds(["encounterSelect", "selectEncounter"]);
    if (encSel) {
      encSel.innerHTML = window.SimLab.DATA.encounters.filter(function (e) { return e.implemented; }).map(function (e) {
        var unl = window.SimLab.State.isEncounterUnlocked(e.id);
        return '<option value="' + e.id + '"' + (e.id === st.currentEncounter ? " selected" : "") + (!unl ? " disabled" : "") + '>' +
          (unl ? "" : "🔒 ") + e.shortLabel + "</option>";
      }).join("");
    }

    var dock = byIds(["buildingDock", "quickNav"]);
    if (dock) {
      dock.innerHTML = window.SimLab.DATA.buildings.map(function (b) {
        var acc = window.SimLab.ParkIso ? window.SimLab.ParkIso.isBuildingAccessible(b) : b.available;
        return '<button type="button" class="dock-btn' + (!acc ? " locked" : "") + '" data-dock-b="' + b.id + '">' +
          '<span>' + (acc ? b.icon : "🔒") + "</span> " + b.shortName + "</button>";
      }).join("");
      dock.querySelectorAll("[data-dock-b]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var bid = btn.getAttribute("data-dock-b");
          if (window.SimLab.ParkIso) {
            window.SimLab.ParkIso.walkToBuilding(bid, true);
          } else {
            openLabModal(bid);
          }
        });
      });
    }
  }

  function setText(ids, val) {
    var el = byIds(ids);
    if (el) el.textContent = val;
  }

  function toast(msg, type) {
    var container = document.getElementById("toastContainer");
    if (!container) return;
    var el = document.createElement("div");
    el.className = "sim-toast " + (type || "info");
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(function () {
      el.style.opacity = "0";
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 300);
    }, 3600);
  }

  function escapeHtml(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* Estilos de garantia para os componentes internos dos laboratórios e modais */
  function injectFallbackStylesIfNeeded() {
    if (document.getElementById("simlab-runtime-css")) return;
    var style = document.createElement("style");
    style.id = "simlab-runtime-css";
    style.textContent =
      ".sim-shell{display:flex;flex-direction:column;height:100vh;overflow:hidden;font-family:Inter,system-ui,sans-serif;background:#e2e8f0;color:#0f172a}" +
      ".sim-topbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:8px 14px;background:#0f172a;color:#fff;z-index:20}" +
      ".sim-brand,.sim-kpis,.sim-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}" +
      ".avatar-chip{display:flex;align-items:center;gap:8px;background:#1e293b;border:1px solid #334155;color:#fff;padding:4px 10px 4px 5px;border-radius:999px;cursor:pointer}" +
      ".avatar-mini{width:30px;height:30px;border-radius:50%;overflow:hidden;background:#e2e8f0;display:inline-flex;align-items:center;justify-content:center}" +
      ".avatar-mini svg{width:30px;height:36px}.avatar-chip small{display:block;font-size:10px;color:#94a3b8}" +
      ".kpi-pill{background:#1e293b;border:1px solid #334155;padding:4px 10px;border-radius:8px;font-size:12px;display:flex;gap:6px;align-items:center}" +
      ".kpi-pill strong{color:#38bdf8}.btn-hud,.hud-select{background:#1e293b;color:#f8fafc;border:1px solid #334155;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer}" +
      ".btn-hud.primary{background:#2563eb;border-color:#3b82f6}.btn-hud.active{background:#0284c7;border-color:#38bdf8}" +
      ".pill-count{background:rgba(255,255,255,.22);padding:1px 6px;border-radius:999px;font-size:11px;margin-left:4px}" +
      ".sim-stage{position:relative;flex:1;overflow:hidden}#parkCanvas{display:block;width:100%;height:100%}" +
      ".building-dock{position:absolute;bottom:14px;left:50%;transform:translateX(-50%);display:flex;gap:6px;flex-wrap:wrap;justify-content:center;background:rgba(15,23,42,.86);padding:6px 10px;border-radius:14px;backdrop-filter:blur(6px);z-index:10;max-width:95%}" +
      ".dock-btn{background:#1e293b;color:#fff;border:1px solid #334155;padding:6px 10px;border-radius:9px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}" +
      ".dock-btn:hover{background:#2563eb}.dock-btn.locked{opacity:.58}" +
      ".sim-modal-backdrop{position:fixed;inset:0;background:rgba(15,23,42,.62);display:flex;align-items:center;justify-content:center;padding:16px;z-index:100;backdrop-filter:blur(3px)}" +
      ".sim-modal-backdrop.hidden{display:none!important}" +
      ".sim-modal{background:#f8fafc;color:#0f172a;border-radius:16px;width:100%;max-height:90vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 60px rgba(15,23,42,.35)}" +
      ".modal-lg{max-width:940px}.modal-md{max-width:700px}" +
      ".sim-modal-header{display:flex;justify-content:space-between;align-items:flex-start;padding:14px 18px;background:#0f172a;color:#fff}" +
      ".sim-modal-header h3{margin:0;font-size:17px}.sim-modal-header p{margin:3px 0 0;font-size:12px;color:#cbd5e1}" +
      ".sim-modal-close{background:rgba(255,255,255,.15);border:none;color:#fff;width:30px;height:30px;border-radius:8px;cursor:pointer;font-size:15px}" +
      ".sim-modal-body{padding:16px;overflow-y:auto}" +
      ".lab-tabs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px}" +
      ".lab-tab-btn{padding:8px 13px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;font-weight:600;font-size:12.5px;cursor:pointer}" +
      ".lab-tab-btn.active{background:#2563eb;color:#fff;border-color:#2563eb}.lab-tab-btn.locked{opacity:.55}" +
      ".lab-grid-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:14px}" +
      ".lab-card{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px}.lab-card h4{margin:0 0 8px;font-size:14.5px}" +
      ".lab-hint{margin:0 0 10px;font-size:12.5px;color:#475569}.lab-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}" +
      ".btn-primary,.btn-secondary,.btn-ok,.btn-danger,.btn-mini{padding:8px 14px;border-radius:9px;border:none;font-weight:600;font-size:12.5px;cursor:pointer}" +
      ".btn-primary{background:#2563eb;color:#fff}.btn-secondary{background:#e2e8f0;color:#0f172a}.btn-ok{background:#10b981;color:#fff}.btn-danger{background:#dc2626;color:#fff}.btn-mini{padding:4px 9px;font-size:11.5px;background:#2563eb;color:#fff}" +
      ".epi-list,.fives-list{display:flex;flex-direction:column;gap:8px}" +
      ".epi-card{display:flex;align-items:center;gap:10px;text-align:left;padding:9px 11px;border:1.5px solid #e2e8f0;border-radius:10px;background:#f8fafc;cursor:pointer}" +
      ".epi-card.selected{border-color:#2563eb;background:#eff6ff}.epi-card.danger{border-color:#ef4444;background:#fef2f2}" +
      ".epi-icon{font-size:22px}.epi-info{flex:1}.epi-title{font-weight:700;font-size:13px}.epi-desc{font-size:11.5px;color:#475569}" +
      ".badge-norm{font-size:10px;background:#e2e8f0;padding:1px 6px;border-radius:6px;font-weight:700}" +
      ".avatar-stage{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}.avatar-preview-box{width:155px;height:185px;margin:6px auto}" +
      ".status-pill{display:inline-block;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:700}.status-pill.ok{background:#dcfce7;color:#166534}.status-pill.warn{background:#fef3c7;color:#92400e}" +
      ".waste-row{border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-bottom:8px;background:#f8fafc}.waste-label{margin-bottom:8px;font-size:13px}" +
      ".waste-bins{display:flex;flex-wrap:wrap;gap:6px}.waste-bin-btn{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:8px;border:1.5px solid #cbd5e1;background:#fff;font-size:12px;font-weight:600;cursor:pointer}" +
      ".waste-bin-btn.selected{border-color:var(--bin-color);box-shadow:0 0 0 2px rgba(37,99,235,.2)}.bin-dot{width:10px;height:10px;border-radius:50%}" +
      ".lab-alert-banner{background:#fef3c7;border:1px solid #f59e0b;color:#92400e;padding:9px 12px;border-radius:10px;font-size:12.5px;margin-bottom:12px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}" +
      ".table-wrap{overflow-x:auto}.lab-table{width:100%;border-collapse:collapse;font-size:12.5px}.lab-table th,.lab-table td{padding:7px 8px;border-bottom:1px solid #e2e8f0;text-align:left}.lab-table th{background:#f1f5f9}" +
      ".nr12-panel{border-radius:10px;padding:12px;border:1.5px solid #fca5a5;background:#fef2f2}.nr12-panel.safe{border-color:#86efac;background:#f0fdf4}.nr12-status{font-weight:800;font-size:12.5px;margin-bottom:10px}" +
      ".check-card{display:flex;align-items:flex-start;gap:8px;padding:8px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:7px;font-size:12.5px;cursor:pointer}" +
      ".fives-card{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid #e2e8f0;border-radius:10px;background:#f8fafc}.fives-card.done{border-color:#86efac;background:#f0fdf4}" +
      ".fives-icon{font-size:22px}.fives-body{flex:1}.fives-title{font-weight:700;font-size:13px}.fives-desc{font-size:12px;color:#475569}" +
      ".lab-range{width:100%;margin:8px 0}.range-label{font-size:13px;display:block}.ergo-viz{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:6px;margin-bottom:8px}" +
      ".shelf-box{display:flex;flex-direction:column;gap:8px;background:#f8fafc;padding:10px;border-radius:10px;border:1px solid #e2e8f0;font-size:12.5px}" +
      ".tag-ok{color:#059669;font-weight:700}.tag-bad{color:#dc2626;font-weight:700}" +
      ".layout-choices{display:flex;flex-direction:column;gap:8px}.layout-opt{padding:10px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:12.5px;display:flex;flex-direction:column;gap:3px}" +
      ".layout-opt.selected-bad{border-color:#fca5a5;background:#fef2f2}.layout-opt.selected-ok{border-color:#34d399;background:#ecfdf5}" +
      ".pareto-chart-box{background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:8px}.pareto-options{display:flex;flex-direction:column;gap:6px}" +
      ".pareto-opt{text-align:left;padding:8px 10px;border-radius:8px;border:1.5px solid #e2e8f0;background:#fff;font-size:12.5px;cursor:pointer}.pareto-opt.selected{border-color:#2563eb;background:#eff6ff}" +
      ".m6-row{margin-bottom:10px;font-size:12.5px}.m6-row label{display:block;font-weight:600;margin-bottom:4px}.lab-select,.form-5w2h input,.unlock-row input,.clip-note{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;font-size:12.5px;font-family:inherit}" +
      ".form-5w2h{display:flex;flex-direction:column;gap:8px}.unlock-row{display:flex;gap:8px}" +
      ".trail-bar{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}.trail-pill{padding:5px 10px;border-radius:999px;border:1px solid #cbd5e1;background:#fff;font-size:11.5px;font-weight:600;cursor:pointer}.trail-pill.active{background:#0f172a;color:#fff;border-color:#0f172a}.trail-pill.locked{opacity:.55}" +
      ".progress-wrap{position:relative;height:22px;background:#e2e8f0;border-radius:999px;overflow:hidden;margin-bottom:12px}.progress-bar{height:100%;background:linear-gradient(90deg,#2563eb,#10b981);transition:width .3s}.progress-wrap span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;color:#0f172a}" +
      ".clip-task{border:1px solid #e2e8f0;border-radius:10px;padding:10px;margin-bottom:8px;background:#f8fafc}.clip-task.done{border-color:#86efac;background:#f0fdf4}.clip-check-row{display:flex;gap:8px;align-items:center;font-size:13px;cursor:pointer}.clip-desc{margin:4px 0 6px;font-size:12px;color:#475569}" +
      ".clip-sim-row{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:6px;font-size:12.5px}.lab-sep{border:none;border-top:1px solid #e2e8f0;margin:12px 0}" +
      ".av-group{margin-top:8px}.av-group>span{display:block;font-size:11.5px;font-weight:700;color:#475569;margin-bottom:4px}.swatch-row,.pill-row{display:flex;gap:6px;flex-wrap:wrap}" +
      ".swatch-btn{width:24px;height:24px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #94a3b8;cursor:pointer}.swatch-btn.active{box-shadow:0 0 0 2.5px #2563eb}" +
      ".opt-pill{padding:4px 9px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;font-size:11.5px;font-weight:600;cursor:pointer}.opt-pill.active{background:#2563eb;color:#fff;border-color:#2563eb}" +
      ".toast-container{position:fixed;bottom:18px;right:18px;display:flex;flex-direction:column;gap:8px;z-index:200;max-width:340px}" +
      ".sim-toast{padding:10px 14px;border-radius:10px;color:#fff;font-size:12.5px;font-weight:600;box-shadow:0 10px 25px rgba(15,23,42,.25);transition:opacity .3s}" +
      ".sim-toast.success{background:#059669}.sim-toast.warn{background:#d97706}.sim-toast.error{background:#dc2626}.sim-toast.info{background:#1e293b}";
    document.head.appendChild(style);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  return {
    openLab: openLabModal,
    openClipboard: openClipboardModal,
    openProfile: openProfileModal,
    openTeacher: openTeacherModal,
    refreshUI: refreshUI,
    toast: toast
  };
})();