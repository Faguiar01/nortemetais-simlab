/* ==========================================================================
   NorteMetais SimLab 4.0 — Controlador Geral (Avatar, Parque 2.5D, Labs e HUD)
   ========================================================================== */

window.SimLab = window.SimLab || {};

window.SimLab.App = (function () {
  var currentBuildingId = null;
  var openModalId = null;

  function boot() {
    window.SimLab.State.load();
    injectLabInnerStyles();
    bindAvatarScreen();
    bindTopbarAndModals();

    var canvas = document.getElementById("park-canvas");
    if (canvas && window.SimLab.ParkIso) {
      window.SimLab.ParkIso.init(canvas, {
        onEnterBuilding: handleEnterBuilding,
        isModalOpen: function () { return !!openModalId; }
      });
    }

    var st = window.SimLab.State.get();
    if (st.profileReady) {
      showAppShell();
    } else {
      showAvatarScreen();
    }
  }

  /* ========================================================================
     1. TELA DE CRIAÇÃO DE AVATAR
     ======================================================================== */
  function showAvatarScreen() {
    var avScreen = document.getElementById("avatar-screen");
    var appShell = document.getElementById("app-shell");
    if (avScreen) avScreen.classList.remove("hidden");
    if (appShell) appShell.classList.add("hidden");
    renderAvatarCustomizer();
  }

  function showAppShell() {
    var avScreen = document.getElementById("avatar-screen");
    var appShell = document.getElementById("app-shell");
    if (avScreen) avScreen.classList.add("hidden");
    if (appShell) appShell.classList.remove("hidden");

    refreshUI();
    if (!currentBuildingId) {
      renderParkOverviewInspector();
    }
    if (window.SimLab.ParkIso) {
      setTimeout(function () { window.SimLab.ParkIso.resize(); }, 40);
    }
  }

  function renderAvatarCustomizer() {
    var st = window.SimLab.State.get();
    var opts = window.SimLab.DATA.avatarOptions;

    var nameInp = document.getElementById("input-name");
    var squadInp = document.getElementById("input-squad");
    var classInp = document.getElementById("input-class");
    if (nameInp && !nameInp.value) nameInp.value = st.user.name !== "Aprendiz" ? st.user.name : "";
    if (squadInp && !squadInp.value) squadInp.value = st.user.squad !== "Squad Alfa" ? st.user.squad : "";
    if (classInp && !classInp.value) classInp.value = st.user.className !== "APR-2026" ? st.user.className : "";

    updateAvatarPreview();

    renderSwatches("opt-skin", opts.skins, st.avatar.skin, function (hex) {
      st.avatar.skin = hex;
      updateAvatarPreview();
    });

    renderPills("opt-hair-style", opts.hairStyles, st.avatar.hairStyle, function (id) {
      st.avatar.hairStyle = id;
      updateAvatarPreview();
    });

    renderSwatches("opt-hair-color", opts.hairColors, st.avatar.hairColor, function (hex) {
      st.avatar.hairColor = hex;
      updateAvatarPreview();
    });

    renderSwatches("opt-uniform", opts.uniforms, st.avatar.uniform, function (hex) {
      st.avatar.uniform = hex;
      updateAvatarPreview();
    });

    renderPills("opt-accessory", opts.accessories, st.avatar.accessory, function (id) {
      st.avatar.accessory = id;
      updateAvatarPreview();
    });
  }

  function renderSwatches(containerId, list, currentHex, onPick) {
    var el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = list.map(function (item) {
      var active = item.hex === currentHex ? " active" : "";
      return '<button type="button" class="swatch-btn' + active + '" style="background:' + item.hex + '" title="' + item.label + '" data-val="' + item.hex + '"></button>';
    }).join("");

    el.querySelectorAll(".swatch-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        el.querySelectorAll(".swatch-btn").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        onPick(btn.getAttribute("data-val"));
      });
    });
  }

  function renderPills(containerId, list, currentId, onPick) {
    var el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = list.map(function (item) {
      var active = item.id === currentId ? " active" : "";
      return '<button type="button" class="pill-opt' + active + '" data-val="' + item.id + '">' + item.label + "</button>";
    }).join("");

    el.querySelectorAll(".pill-opt").forEach(function (btn) {
      btn.addEventListener("click", function () {
        el.querySelectorAll(".pill-opt").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        onPick(btn.getAttribute("data-val"));
      });
    });
  }

  function updateAvatarPreview() {
    var svgHolder = document.getElementById("avatar-preview-svg");
    if (svgHolder) {
      svgHolder.innerHTML = window.SimLab.State.renderAvatarSVG();
    }
    var nameVal = ((document.getElementById("input-name") || {}).value || "").trim() || "Aprendiz";
    var squadVal = ((document.getElementById("input-squad") || {}).value || "").trim() || "Squad Alfa";
    var cap = document.getElementById("preview-name-label");
    if (cap) cap.textContent = nameVal + " • " + squadVal;
  }

  function bindAvatarScreen() {
    ["input-name", "input-squad"].forEach(function (id) {
      var inp = document.getElementById(id);
      if (inp) inp.addEventListener("input", updateAvatarPreview);
    });

    var btnStart = document.getElementById("btn-start-sim");
    if (btnStart) {
      btnStart.addEventListener("click", function () {
        var st = window.SimLab.State.get();
        st.user.name = ((document.getElementById("input-name") || {}).value || "").trim() || "Aprendiz";
        st.user.squad = ((document.getElementById("input-squad") || {}).value || "").trim() || "Squad Alfa";
        st.user.className = ((document.getElementById("input-class") || {}).value || "").trim() || "APR-2026";
        st.profileReady = true;
        window.SimLab.State.save();
        showAppShell();
        toast("Bem-vindo(a), " + st.user.name + "! Comece pela Portaria SST para equipar seus EPIs.", "ok");
      });
    }

    var btnLoadStart = document.getElementById("btn-load-json-start");
    var fileInp = document.getElementById("file-import-json");
    if (btnLoadStart && fileInp) {
      btnLoadStart.addEventListener("click", function () { fileInp.click(); });
      fileInp.addEventListener("change", function (ev) {
        var file = ev.target.files && ev.target.files[0];
        if (!file) return;
        window.SimLab.State.importJSONFile(file, function (ok, msg) {
          toast(msg, ok ? "ok" : "warn");
          if (ok) showAppShell();
        });
        fileInp.value = "";
      });
    }
  }

  /* ========================================================================
     2. TOPBAR, MODAIS E NAVEGAÇÃO ENTRE PARQUE E LABORATÓRIOS
     ======================================================================== */
  function bindTopbarAndModals() {
    onClick("btn-edit-avatar", showAvatarScreen);
    onClick("btn-open-clipboard", openClipboardModal);
    onClick("btn-open-unlock", openUnlockModal);
    onClick("encounter-badge", openUnlockModal);
    onClick("btn-open-teacher", openTeacherModal);
    onClick("btn-back-park", closeBuildingLab);

    onClick("toggle-spaghetti", function () {
      var st = window.SimLab.State.get();
      st.overlays.spaghetti = !st.overlays.spaghetti;
      window.SimLab.State.save();
      refreshUI();
      toast(st.overlays.spaghetti ? "Camada Diagrama Espaguete ativada no mapa!" : "Diagrama Espaguete ocultado.", "info");
    });

    onClick("toggle-alerts", function () {
      var st = window.SimLab.State.get();
      st.overlays.alerts = !st.overlays.alerts;
      window.SimLab.State.save();
      refreshUI();
    });

    onClick("btn-submit-code", function () {
      var inp = document.getElementById("input-unlock-code");
      var code = inp ? inp.value : "";
      var res = window.SimLab.State.unlockByCode(code);
      toast(res.msg, res.ok ? "ok" : "warn");
      if (res.ok) {
        if (inp) inp.value = "";
        refreshUI();
        renderUnlockModalBody();
        if (!currentBuildingId) renderParkOverviewInspector();
      }
    });

    onClick("btn-export-json-clip", function () {
      window.SimLab.State.exportJSON();
      toast("Turno salvo em arquivo .JSON!", "ok");
    });

    onClick("btn-export-csv-clip", function () {
      window.SimLab.State.exportStoppagesCSV();
      toast("Planilha .CSV de paradas baixada para o Excel!", "ok");
    });

    onClick("btn-print-report", generatePrintReport);

    /* Fechar modais pelo botão X ou clique fora */
    document.querySelectorAll("[data-close]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        closeModal(btn.getAttribute("data-close"));
      });
    });

    document.querySelectorAll(".modal-backdrop").forEach(function (bg) {
      bg.addEventListener("click", function (ev) {
        if (ev.target === bg) closeModal(bg.id);
      });
    });

    window.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape") {
        if (openModalId) closeModal(openModalId);
        else if (currentBuildingId) closeBuildingLab();
      }
    });
  }

  function onClick(id, fn) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", fn);
  }

  function openModal(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("hidden");
    openModalId = id;
  }

  function closeModal(id) {
    var el = document.getElementById(id || openModalId);
    if (el) el.classList.add("hidden");
    openModalId = null;
  }

  /* ========================================================================
     3. ENTRADA NOS PRÉDIOS (LABORATÓRIO CLOSE-UP + PAINEL DIREITO)
     ======================================================================== */
  function handleEnterBuilding(building) {
    if (!building.available) {
      toast(building.name + " será liberado nas próximas entregas do SimLab.", "info");
      return;
    }
    if (!window.SimLab.ParkIso.isBuildingAccessible(building)) {
      toast("Libere o Encontro " + building.minEncounter + " com o código do instrutor para entrar aqui.", "warn");
      openUnlockModal();
      return;
    }
    openBuildingLab(building.id);
  }

  function openBuildingLab(buildingId) {
    var b = window.SimLab.DATA.buildings.find(function (item) { return item.id === buildingId; });
    if (!b) return;
    currentBuildingId = b.id;

    var parkView = document.getElementById("park-view");
    var labView = document.getElementById("lab-view");
    if (parkView) parkView.classList.add("hidden");
    if (labView) labView.classList.remove("hidden");

    setText("lab-title", b.icon + " " + b.name);
    setText("lab-subtitle", b.subtitle || b.desc);
    setText("lab-status-pill", "Interaja com o cenário à esquerda ou aplique os dados ao lado");

    renderLabCloseUpIllustration(b.id);

    var inspector = document.getElementById("inspector-panel");
    window.SimLab.Labs.renderBuildingLab(b.id, inspector, {
      toast: toast,
      onStateChange: function () {
        refreshUI();
        renderLabCloseUpIllustration(b.id);
      },
      switchBuilding: function (nextId) {
        openBuildingLab(nextId);
      },
      showSpaghettiOnMap: function () {
        window.SimLab.State.get().overlays.spaghetti = true;
        window.SimLab.State.save();
        closeBuildingLab();
        refreshUI();
        toast("Diagrama Espaguete ativado sobre o Parque 2.5D!", "info");
      }
    });
  }

  function closeBuildingLab() {
    currentBuildingId = null;
    var parkView = document.getElementById("park-view");
    var labView = document.getElementById("lab-view");
    if (labView) labView.classList.add("hidden");
    if (parkView) parkView.classList.remove("hidden");

    renderParkOverviewInspector();
    refreshUI();
    if (window.SimLab.ParkIso) {
      setTimeout(function () { window.SimLab.ParkIso.resize(); }, 30);
    }
  }

  /* Ilustração interativa em Close-Up do Laboratório no palco principal */
  function renderLabCloseUpIllustration(buildingId) {
    var box = document.getElementById("lab-scene-container");
    if (!box) return;
    var st = window.SimLab.State.get();
    var p = st.progress;

    if (buildingId === "portaria") {
      box.innerHTML =
        '<div class="lab-svg-stage">' +
        '<svg viewBox="0 0 800 460" width="100%" height="100%">' +
        '<defs><linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e0f2fe"/><stop offset="100%" stop-color="#f8fafc"/></linearGradient></defs>' +
        '<rect width="800" height="330" fill="url(#wallG)"/>' +
        '<rect y="330" width="800" height="130" fill="#cbd5e1"/>' +
        '<line x1="0" y1="330" x2="800" y2="330" stroke="#94a3b8" stroke-width="3"/>' +
        /* Armários EPI */
        '<rect x="45" y="75" width="210" height="255" rx="10" fill="#0284c7" stroke="#0369a1" stroke-width="3"/>' +
        '<text x="150" y="105" text-anchor="middle" fill="#fff" font-weight="800" font-size="15">VESTIÁRIO NR-6</text>' +
        '<rect x="65" y="122" width="170" height="185" rx="6" fill="#e0f2fe"/>' +
        '<text x="150" y="165" text-anchor="middle" font-size="34">⛑️ 🥽 🎧</text>' +
        '<text x="150" y="215" text-anchor="middle" font-size="34">🧤 🥾</text>' +
        '<rect x="85" y="245" width="130" height="34" rx="8" fill="' + (p.epiReady ? "#10b981" : "#f59e0b") + '"/>' +
        '<text x="150" y="267" text-anchor="middle" fill="#fff" font-weight="800" font-size="13">' + (p.epiReady ? "EPIs OK ✔" : "EQUIPAR EPIs") + "</text>" +
        /* Operador no centro */
        '<g transform="translate(320,135)">' + window.SimLab.State.renderAvatarSVG() + "</g>" +
        /* 4 Coletores CONAMA 275 à direita */
        '<text x="635" y="105" text-anchor="middle" fill="#0f172a" font-weight="800" font-size="15">ILHA CONAMA 275</text>' +
        buildBinSVG(510, 175, "#2563eb", "PAPEL") +
        buildBinSVG(580, 175, "#dc2626", "PLÁSTICO") +
        buildBinSVG(650, 175, "#eab308", "METAL") +
        buildBinSVG(720, 175, "#ea580c", "PERIGOSO") +
        '<rect x="515" y="348" width="245" height="34" rx="10" fill="' + (p.wasteCompleted ? "#10b981" : "#334155") + '"/>' +
        '<text x="637" y="370" text-anchor="middle" fill="#fff" font-weight="700" font-size="13">' + (p.wasteCompleted ? "✅ Coleta Seletiva Auditada" : "Separe os 4 resíduos ao lado →") + "</text>" +
        "</svg></div>";
    } else if (buildingId === "galpao") {
      var clean = p.fiveSCompleted;
      box.innerHTML =
        '<div class="lab-svg-stage">' +
        '<svg viewBox="0 0 800 460" width="100%" height="100%">' +
        '<rect width="800" height="310" fill="#f1f5f9"/>' +
        '<rect y="310" width="800" height="150" fill="' + (clean ? "#dbeafe" : "#cbd5e1") + '"/>' +
        /* Faixas 5S no piso */
        '<rect x="40" y="330" width="720" height="105" rx="8" fill="none" stroke="' + (clean ? "#10b981" : "#f59e0b") + '" stroke-width="5" stroke-dasharray="' + (clean ? "none" : "14,10") + '"/>' +
        /* Prensa 01 (NR-12) */
        '<rect x="65" y="95" width="190" height="225" rx="12" fill="#334155"/>' +
        '<text x="160" y="125" text-anchor="middle" fill="#fff" font-weight="800" font-size="14">PRENSA 01 (LINHA A)</text>' +
        '<rect x="95" y="145" width="130" height="95" rx="6" fill="#0f172a"/>' +
        (p.nr12Fixed
          ? '<line x1="108" y1="152" x2="108" y2="232" stroke="#10b981" stroke-width="4"/><line x1="212" y1="152" x2="212" y2="232" stroke="#10b981" stroke-width="4"/><rect x="115" y="158" width="90" height="68" fill="rgba(16,185,129,0.22)"/><text x="160" y="197" text-anchor="middle" fill="#34d399" font-weight="800" font-size="12">CORTINA NR-12 ON</text>'
          : '<text x="160" y="196" text-anchor="middle" fill="#ef4444" font-weight="800" font-size="13">⚠️ SEM PROTEÇÃO</text>') +
        '<circle cx="160" cy="278" r="16" fill="' + (p.nr12Fixed ? "#10b981" : "#ef4444") + '"/>' +
        /* Esteira central Linhas B e C */
        '<rect x="300" y="210" width="445" height="44" rx="10" fill="#475569"/>' +
        '<rect x="320" y="176" width="48" height="34" rx="5" fill="#f59e0b"/><rect x="430" y="176" width="48" height="34" rx="5" fill="#2563eb"/><rect x="560" y="176" width="48" height="34" rx="5" fill="#10b981"/>' +
        '<text x="522" y="237" text-anchor="middle" fill="#f8fafc" font-weight="700" font-size="13">ESTEIRA DE MONTAGEM • LINHAS B & C</text>' +
        /* Sujeira ou Selo 5S */
        (!clean
          ? '<ellipse cx="360" cy="382" rx="44" ry="14" fill="rgba(120,53,15,0.45)"/><text x="360" y="386" text-anchor="middle" fill="#fff" font-size="11" font-weight="700">ÓLEO / SUCATA (5S)</text>'
          : '<text x="400" y="388" text-anchor="middle" fill="#047857" font-size="15" font-weight="800">✨ CHÃO DE FÁBRICA PADRONIZADO • PROGRAMA 5S ATIVO</text>') +
        "</svg></div>";
    } else if (buildingId === "almoxarifado") {
      var opt = p.layoutFixed;
      box.innerHTML =
        '<div class="lab-svg-stage">' +
        '<svg viewBox="0 0 800 460" width="100%" height="100%">' +
        '<rect width="800" height="460" fill="#f8fafc"/>' +
        '<text x="400" y="42" text-anchor="middle" fill="#0f172a" font-weight="800" font-size="18">' +
        (opt ? "✅ LAYOUT CELULAR EM U • FLUXO ENXUTO (62 m/turno)" : "⚠️ LAYOUT FUNCIONAL ATUAL • DIAGRAMA ESPAGUETE (185 m/turno)") +
        "</text>" +
        /* Porta-paletes */
        '<rect x="60" y="80" width="200" height="310" rx="12" fill="#fef3c7" stroke="#f59e0b" stroke-width="3"/>' +
        '<text x="160" y="112" text-anchor="middle" fill="#92400e" font-weight="800" font-size="14">SUPERMERCADO KANBAN</text>' +
        '<rect x="85" y="135" width="150" height="55" rx="8" fill="' + (p.almoxZoneOrganized ? "#10b981" : "#ef4444") + '"/><text x="160" y="167" text-anchor="middle" fill="#fff" font-weight="700" font-size="12">RUA A • CHAPAS 1020</text>' +
        '<rect x="85" y="210" width="150" height="55" rx="8" fill="' + (p.almoxZoneOrganized ? "#10b981" : "#f59e0b") + '"/><text x="160" y="242" text-anchor="middle" fill="#fff" font-weight="700" font-size="12">RUA B • BARRAS CNC</text>' +
        '<rect x="85" y="285" width="150" height="55" rx="8" fill="' + (p.almoxZoneOrganized ? "#10b981" : "#94a3b8") + '"/><text x="160" y="317" text-anchor="middle" fill="#fff" font-weight="700" font-size="12">RUA C • FIXADORES</text>' +
        /* Linhas à direita */
        '<rect x="540" y="95" width="200" height="75" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/><text x="640" y="138" text-anchor="middle" fill="#1e40af" font-weight="800">LINHA A • PRENSA</text>' +
        '<rect x="540" y="200" width="200" height="75" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/><text x="640" y="243" text-anchor="middle" fill="#1e40af" font-weight="800">LINHA B • TORNO CNC</text>' +
        '<rect x="540" y="305" width="200" height="75" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="2"/><text x="640" y="348" text-anchor="middle" fill="#1e40af" font-weight="800">LINHA C • MONTAGEM</text>' +
        /* Linhas de fluxo */
        (opt
          ? '<path d="M260 162 L540 132 M260 237 L540 237 M260 312 L540 342" stroke="#10b981" stroke-width="5" stroke-linecap="round"/>'
          : '<path d="M260 162 L440 340 L340 120 L540 237 M260 312 L480 130 L350 350 L540 132 M260 237 L420 95 L410 380 L540 342" fill="none" stroke="#ef4444" stroke-width="3.5" stroke-dasharray="9,7"/>') +
        "</svg></div>";
    } else if (buildingId === "kaizen") {
      var kpis = window.SimLab.State.getKPIs();
      box.innerHTML =
        '<div class="lab-svg-stage">' +
        '<svg viewBox="0 0 800 460" width="100%" height="100%">' +
        '<rect width="800" height="460" fill="#0f172a"/>' +
        '<text x="400" y="48" text-anchor="middle" fill="#f8fafc" font-weight="800" font-size="20">QUADRO DE GESTÃO À VISTA • SALA KAIZEN</text>' +
        buildBoardCard(60, 85, "OEE DA PLANTA", kpis.oee + "%", "#38bdf8") +
        buildBoardCard(300, 85, "SAÚDE SST & 5S", kpis.sst + "%", "#34d399") +
        buildBoardCard(540, 85, "FLUIDEZ LOGÍSTICA", kpis.flow + "%", "#fbbf24") +
        '<rect x="60" y="245" width="680" height="165" rx="14" fill="#1e293b" stroke="#334155" stroke-width="2"/>' +
        '<text x="400" y="285" text-anchor="middle" fill="#e2e8f0" font-weight="700" font-size="15">STATUS DA MELHORIA CONTÍNUA (BLOCO 1)</text>' +
        '<text x="400" y="325" text-anchor="middle" fill="' + (p.paretoSolved ? "#34d399" : "#94a3b8") + '" font-size="14" font-weight="700">' +
        (p.paretoSolved ? "✅ Causa Raiz Prioritária Validada no Pareto: Setup Prensa 01 (145 min)" : "1. Selecione o gargalo nº 1 no Gráfico de Pareto ao lado →") +
        "</text>" +
        '<text x="400" y="362" text-anchor="middle" fill="' + (p.kaizenSolved ? "#34d399" : "#94a3b8") + '" font-size="14" font-weight="700">' +
        (p.kaizenSolved ? "🏆 Plano de Ação 5W2H Aprovado pela Engenharia!" : "2. Classifique os 6M de Ishikawa e registre o Plano 5W2H →") +
        "</text>" +
        "</svg></div>";
    }
  }

  function buildBinSVG(cx, y, color, label) {
    return (
      '<rect x="' + (cx - 26) + '" y="' + y + '" width="52" height="125" rx="8" fill="' + color + '"/>' +
      '<rect x="' + (cx - 30) + '" y="' + (y - 10) + '" width="60" height="16" rx="5" fill="#1e293b"/>' +
      '<text x="' + cx + '" y="' + (y + 145) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">' + label + "</text>"
    );
  }

  function buildBoardCard(x, y, label, val, color) {
    return (
      '<rect x="' + x + '" y="' + y + '" width="200" height="130" rx="14" fill="#1e293b" stroke="#334155" stroke-width="2"/>' +
      '<text x="' + (x + 100) + '" y="' + (y + 38) + '" text-anchor="middle" fill="#94a3b8" font-size="12" font-weight="700">' + label + "</text>" +
      '<text x="' + (x + 100) + '" y="' + (y + 92) + '" text-anchor="middle" fill="' + color + '" font-size="38" font-weight="900">' + val + "</text>"
    );
  }

  /* Painel lateral direito quando o operador está no Parque Isométrico */
  function renderParkOverviewInspector() {
    var box = document.getElementById("inspector-panel");
    if (!box) return;
    var st = window.SimLab.State.get();
    var enc = window.SimLab.DATA.encounters.find(function (e) { return e.id === st.currentEncounter; }) || window.SimLab.DATA.encounters[0];
    var prog = window.SimLab.State.getEncounterProgress(enc.id);

    var buildingCards = window.SimLab.DATA.buildings.map(function (b) {
      var acc = window.SimLab.ParkIso ? window.SimLab.ParkIso.isBuildingAccessible(b) : b.available;
      return (
        '<div class="alert-feed-item ' + (acc ? "" : "done") + '" data-inspect-b="' + b.id + '">' +
        '<span style="font-size:1.35rem">' + (acc ? b.icon : "🔒") + "</span>" +
        '<div style="flex:1">' +
        '<strong style="font-size:0.85rem;display:block">' + b.name + "</strong>" +
        '<span style="font-size:0.75rem;color:#64748b">' + b.desc + "</span>" +
        "</div>" +
        '<span class="btn btn-sm ' + (acc ? "btn-soft" : "btn-ghost") + '">' + (acc ? "Ir →" : "Enc. " + b.minEncounter) + "</span>" +
        "</div>"
      );
    }).join("");

    box.innerHTML =
      '<div class="panel-hero">' +
      '<span class="panel-eyebrow">' + enc.block + " • " + enc.shortLabel + "</span>" +
      "<h3>" + enc.title + "</h3>" +
      "<p>" + enc.theme + "</p>" +
      '<div style="margin-top:10px;display:flex;gap:8px;align-items:center">' +
      '<button type="button" class="btn btn-amber btn-sm" id="btnSideClipboard">📋 Abrir Prancheta (' + prog.done + "/" + prog.total + ")</button>" +
      '<button type="button" class="btn btn-outline btn-sm" id="btnSideUnlock">🔑 Código Aula</button>' +
      "</div>" +
      "</div>" +
      '<div class="info-card">' +
      "<h4>🏭 Prédios do Complexo NorteMetais</h4>" +
      '<p style="margin-bottom:8px">Clique no mapa 2.5D ou escolha um setor abaixo para caminhar até a entrada:</p>' +
      '<div style="display:flex;flex-direction:column;gap:8px">' + buildingCards + "</div>" +
      "</div>";

    var bClip = document.getElementById("btnSideClipboard");
    if (bClip) bClip.addEventListener("click", openClipboardModal);
    var bUnl = document.getElementById("btnSideUnlock");
    if (bUnl) bUnl.addEventListener("click", openUnlockModal);

    box.querySelectorAll("[data-inspect-b]").forEach(function (el) {
      el.addEventListener("click", function () {
        var bid = el.getAttribute("data-inspect-b");
        if (window.SimLab.ParkIso) window.SimLab.ParkIso.walkToBuilding(bid, true);
      });
    });
  }

  /* ========================================================================
     4. MODAIS: PRANCHETA HÍBRIDA, ENCONTROS E PAINEL DOCENTE
     ======================================================================== */
  function openClipboardModal() {
    var st = window.SimLab.State.get();
    var enc = window.SimLab.DATA.encounters.find(function (e) { return e.id === st.currentEncounter; }) || window.SimLab.DATA.encounters[0];
    var body = document.getElementById("clipboard-body");
    if (!body) return;

    setText("clip-eyebrow", enc.block.toUpperCase() + " • " + enc.shortLabel.toUpperCase() + " (4H)");
    setText("clip-title", "Prancheta da Squad — " + enc.title);

    var offHtml = enc.offlineTasks.map(function (t) {
      var done = !!st.offlineChecks[t.id];
      var note = st.offlineNotes[t.id] || "";
      return (
        '<div class="task-item' + (done ? " done" : "") + '">' +
        '<div class="task-item-top">' +
        '<div><strong>' + t.title + "</strong><p>" + t.desc + "</p></div>" +
        '<label style="display:flex;align-items:center;gap:5px;font-size:0.8rem;font-weight:800;cursor:pointer">' +
        '<input type="checkbox" data-off-chk="' + t.id + '" ' + (done ? "checked" : "") + "> Feita</label>" +
        "</div>" +
        '<input type="text" class="task-note-input" data-off-note="' + t.id + '" placeholder="' + t.placeholder + '" value="' + escapeAttr(note) + '">' +
        "</div>"
      );
    }).join("");

    var simHtml = enc.simTasks.map(function (t) {
      var done = !!st.progress[t.checkKey];
      return (
        '<div class="task-item' + (done ? " done" : "") + '">' +
        '<div class="task-item-top">' +
        '<div><strong>' + (done ? "✅ " : "⏳ ") + t.label + "</strong></div>" +
        '<span class="hud-chip ' + (done ? "chip-success" : "chip-warn") + '">' + (done ? "Concluída" : "Pendente") + "</span>" +
        "</div></div>"
      );
    }).join("");

    body.innerHTML =
      '<div class="clipboard-columns">' +
      '<div><div class="clip-col-title"><span>📝 Tarefas Fora do SimLab (Sala / Excel)</span></div>' + (offHtml || "<p>Sem tarefas externas.</p>") + "</div>" +
      '<div><div class="clip-col-title"><span>🏭 Ações nos Laboratórios do SimLab</span></div>' + (simHtml || "<p>Módulo em implantação.</p>") + "</div>" +
      "</div>";

    body.querySelectorAll("[data-off-chk]").forEach(function (chk) {
      chk.addEventListener("change", function () {
        st.offlineChecks[chk.getAttribute("data-off-chk")] = chk.checked;
        window.SimLab.State.save();
        refreshUI();
        openClipboardModal();
      });
    });

    body.querySelectorAll("[data-off-note]").forEach(function (inp) {
      inp.addEventListener("input", function () {
        st.offlineNotes[inp.getAttribute("data-off-note")] = inp.value;
        window.SimLab.State.save();
      });
    });

    openModal("modal-clipboard");
  }

  function openUnlockModal() {
    renderUnlockModalBody();
    openModal("modal-unlock");
  }

  function renderUnlockModalBody() {
    var st = window.SimLab.State.get();
    var listEl = document.getElementById("encounters-list");
    if (!listEl) return;

    listEl.innerHTML = window.SimLab.DATA.encounters.map(function (enc) {
      var unlocked = window.SimLab.State.isEncounterUnlocked(enc.id);
      var active = st.currentEncounter === enc.id;
      var prog = window.SimLab.State.getEncounterProgress(enc.id);
      var tagHtml = !enc.implemented
        ? '<span class="enc-tag soon">Próxima Entrega</span>'
        : (unlocked ? '<span class="enc-tag open">Liberado (' + prog.done + "/" + prog.total + ")</span>" : '<span class="enc-tag">Bloqueado</span>');

      return (
        '<div class="enc-card ' + (active ? "active" : (unlocked ? "" : "locked")) + '">' +
        '<div><div class="enc-card-head"><strong>' + enc.shortLabel + "</strong>" + tagHtml + "</div>" +
        '<h4 style="margin:6px 0 4px;font-size:0.95rem">' + enc.title + "</h4>" +
        '<p style="font-size:0.8rem;color:#64748b">' + enc.theme + "</p></div>" +
        (unlocked && enc.implemented
          ? '<button type="button" class="btn btn-sm ' + (active ? "btn-primary" : "btn-outline") + '" data-sel-enc="' + enc.id + '">' + (active ? "Encontro Ativo" : "Ativar este Encontro") + "</button>"
          : "") +
        "</div>"
      );
    }).join("");

    listEl.querySelectorAll("[data-sel-enc]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        st.currentEncounter = parseInt(btn.getAttribute("data-sel-enc"), 10);
        window.SimLab.State.save();
        refreshUI();
        renderUnlockModalBody();
        if (!currentBuildingId) renderParkOverviewInspector();
        toast("Encontro " + st.currentEncounter + " selecionado!", "info");
      });
    });
  }

  function openTeacherModal() {
    var st = window.SimLab.State.get();
    var body = document.getElementById("teacher-body");
    if (!body) return;

    if (!st.teacherUnlocked) {
      body.innerHTML =
        '<div class="info-card">' +
        '<h4>🔐 Autenticação do Instrutor</h4>' +
        '<p style="margin-bottom:10px">Digite o PIN docente para visualizar os códigos de aula e liberar encontros (padrão: <strong>SENAI</strong>).</p>' +
        '<div class="unlock-row">' +
        '<input type="password" id="pin-teacher-inp" placeholder="PIN (SENAI)">' +
        '<button type="button" class="btn btn-primary" id="btn-pin-enter">Acessar</button>' +
        "</div></div>";
      document.getElementById("btn-pin-enter").addEventListener("click", function () {
        var val = ((document.getElementById("pin-teacher-inp") || {}).value || "").trim().toUpperCase();
        if (val === window.SimLab.DATA.teacherPin) {
          st.teacherUnlocked = true;
          window.SimLab.State.save();
          openTeacherModal();
        } else {
          toast("PIN incorreto.", "warn");
        }
      });
    } else {
      var rows = window.SimLab.DATA.encounters.filter(function (e) { return e.implemented; }).map(function (e) {
        var unl = window.SimLab.State.isEncounterUnlocked(e.id);
        return (
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid #e2e8f0">' +
          '<div><strong>' + e.shortLabel + '</strong> • Código: <code style="background:#eff6ff;padding:2px 6px;border-radius:6px;font-weight:800">' + e.code + "</code></div>" +
          (unl ? '<span class="hud-chip chip-success">Liberado</span>' : '<button type="button" class="btn btn-sm btn-primary" data-t-code="' + e.code + '">Liberar Agora</button>') +
          "</div>"
        );
      }).join("");

      body.innerHTML =
        '<div class="info-card">' +
        '<h4>🔑 Códigos de Liberação por Encontro</h4>' +
        rows +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' +
        '<button type="button" class="btn btn-success btn-sm" id="btn-t-all">🔓 Liberar Todo o Bloco 1</button>' +
        '<button type="button" class="btn btn-danger btn-sm" id="btn-t-reset">🗑️ Resetar Máquina</button>' +
        "</div></div>";

      body.querySelectorAll("[data-t-code]").forEach(function (b) {
        b.addEventListener("click", function () {
          window.SimLab.State.unlockByCode(b.getAttribute("data-t-code"));
          refreshUI();
          openTeacherModal();
          toast("Encontro liberado!", "ok");
        });
      });

      document.getElementById("btn-t-all").addEventListener("click", function () {
        window.SimLab.State.teacherUnlockAllBlock1();
        refreshUI();
        openTeacherModal();
        toast("Todos os encontros do Bloco 1 liberados!", "ok");
      });

      document.getElementById("btn-t-reset").addEventListener("click", function () {
        if (confirm("Zerar todo o progresso salvo neste navegador?")) {
          window.SimLab.State.resetAll();
          closeModal("modal-teacher");
          showAvatarScreen();
        }
      });
    }

    openModal("modal-teacher");
  }

  /* ========================================================================
     5. ATUALIZAÇÃO DO HUD E RELATÓRIO DE IMPRESSÃO / PDF
     ======================================================================== */
  function refreshUI() {
    var st = window.SimLab.State.get();
    var kpis = window.SimLab.State.getKPIs();
    var enc = window.SimLab.DATA.encounters.find(function (e) { return e.id === st.currentEncounter; }) || window.SimLab.DATA.encounters[0];
    var prog = window.SimLab.State.getEncounterProgress(enc.id);

    setText("enc-badge-label", enc.shortLabel);
    setText("hud-user-name", st.user.name);
    setText("hud-user-squad", st.user.squad + " • " + st.user.className);
    setText("clipboard-badge", prog.done + "/" + prog.total);

    var mini = document.getElementById("hud-avatar-mini");
    if (mini) mini.innerHTML = window.SimLab.State.renderAvatarSVG();

    updateGauge("ring-oee", "val-oee", kpis.oee);
    updateGauge("ring-sst", "val-sst", kpis.sst);
    updateGauge("ring-flow", "val-flow", kpis.flow);

    var chipEpi = document.getElementById("chip-epi");
    if (chipEpi) {
      chipEpi.className = "hud-chip " + (st.progress.epiReady ? "chip-success" : "chip-danger");
      chipEpi.textContent = st.progress.epiReady
        ? "🦺 EPI NR-6: Equipado e Validado"
        : "🦺 EPI NR-6: Pendente (Ir à Portaria)";
    }

    var chipShift = document.getElementById("chip-shift");
    if (chipShift) {
      chipShift.textContent = "🏭 " + enc.shortLabel + " — " + enc.title;
    }

    var btnSpag = document.getElementById("toggle-spaghetti");
    if (btnSpag) btnSpag.classList.toggle("active", !!st.overlays.spaghetti);
    var btnAlrt = document.getElementById("toggle-alerts");
    if (btnAlrt) btnAlrt.classList.toggle("active", !!st.overlays.alerts);

    var qb = document.getElementById("quick-buildings");
    if (qb) {
      qb.innerHTML = window.SimLab.DATA.buildings.map(function (b) {
        var acc = window.SimLab.ParkIso ? window.SimLab.ParkIso.isBuildingAccessible(b) : b.available;
        return '<button type="button" class="btn-chip' + (acc ? "" : " locked") + '" data-qb="' + b.id + '">' +
          (acc ? b.icon : "🔒") + " " + b.shortName + "</button>";
      }).join("");
      qb.querySelectorAll("[data-qb]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var bid = btn.getAttribute("data-qb");
          if (window.SimLab.ParkIso) window.SimLab.ParkIso.walkToBuilding(bid, true);
        });
      });
    }
  }

  function updateGauge(ringId, valId, pct) {
    setText(valId, pct + "%");
    var ring = document.getElementById(ringId);
    if (ring) {
      var circ = 113.1;
      ring.style.strokeDashoffset = (circ * (1 - pct / 100)).toFixed(1);
    }
  }

  function generatePrintReport() {
    var st = window.SimLab.State.get();
    var kpis = window.SimLab.State.getKPIs();
    var area = document.getElementById("print-report");
    if (!area) return;

    var tasksRows = "";
    window.SimLab.DATA.encounters.filter(function (e) { return e.implemented; }).forEach(function (e) {
      e.offlineTasks.forEach(function (t) {
        var ok = st.offlineChecks[t.id] ? "Concluída" : "Pendente";
        var note = st.offlineNotes[t.id] || "—";
        tasksRows += "<tr><td>" + e.shortLabel + "</td><td>" + t.title + "</td><td>" + ok + "</td><td>" + escapeAttr(note) + "</td></tr>";
      });
    });

    area.innerHTML =
      '<div class="print-header"><div><h2>NorteMetais SimLab 4.0 — Comprovante de Turno</h2>' +
      "<p>Operador: <strong>" + escapeAttr(st.user.name) + "</strong> | Squad: <strong>" + escapeAttr(st.user.squad) + "</strong> | Turma: <strong>" + escapeAttr(st.user.className) + "</strong></p></div>" +
      "<div><p>Emitido em: " + new Date().toLocaleString("pt-BR") + "</p></div></div>" +
      '<div class="print-grid">' +
      '<div class="print-box"><strong>OEE da Planta:</strong> ' + kpis.oee + "%</div>" +
      '<div class="print-box"><strong>Saúde SST / 5S:</strong> ' + kpis.sst + "%</div>" +
      '<div class="print-box"><strong>Fluidez Logística:</strong> ' + kpis.flow + "%</div>" +
      "</div>" +
      "<h3>Registro das Atividades Híbridas (Bloco 1)</h3>" +
      '<table class="print-table"><thead><tr><th>Encontro</th><th>Atividade</th><th>Status</th><th>Evidência / Anotação da Squad</th></tr></thead><tbody>' +
      tasksRows + "</tbody></table>";

    window.print();
  }

  function setText(id, txt) {
    var el = document.getElementById(id);
    if (el) el.textContent = txt;
  }

  function escapeAttr(str) {
    return String(str || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  }

  function toast(msg, type) {
    var box = document.getElementById("toast-container");
    if (!box) return;
    var el = document.createElement("div");
    el.className = "toast " + (type || "info");
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(function () {
      el.style.opacity = "0";
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 280);
    }, 3400);
  }

  /* Estilos complementares para os controles internos dos laboratórios */
  function injectLabInnerStyles() {
    if (document.getElementById("simlab-inner-css")) return;
    var s = document.createElement("style");
    s.id = "simlab-inner-css";
    s.textContent =
      ".lab-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}" +
      ".lab-tab-btn{padding:7px 11px;border-radius:9px;border:1.5px solid #cbd5e1;background:#fff;font-weight:700;font-size:.78rem;cursor:pointer}" +
      ".lab-tab-btn.active{background:#2563eb;color:#fff;border-color:#2563eb}.lab-tab-btn.locked{opacity:.55}" +
      ".lab-grid-2{display:flex;flex-direction:column;gap:12px}" +
      ".lab-card{background:#f8fafc;border:1.5px solid #dbe3ee;border-radius:14px;padding:13px}" +
      ".lab-card h4{margin:0 0 6px;font-size:.9rem;color:#0f172a}.lab-hint{font-size:.8rem;color:#475569;margin-bottom:10px;line-height:1.4}" +
      ".lab-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px}" +
      ".epi-list,.fives-list,.pareto-options,.layout-choices,.form-5w2h{display:flex;flex-direction:column;gap:8px}" +
      ".epi-card{display:flex;align-items:center;gap:10px;text-align:left;padding:9px 11px;border:1.5px solid #cbd5e1;border-radius:11px;background:#fff;cursor:pointer}" +
      ".epi-card.selected{border-color:#2563eb;background:#eff6ff}.epi-card.danger{border-color:#ef4444;background:#fef2f2}" +
      ".epi-icon{font-size:1.35rem}.epi-info{flex:1}.epi-title{font-weight:800;font-size:.82rem}.epi-desc{font-size:.74rem;color:#475569}" +
      ".badge-norm{font-size:.68rem;background:#e2e8f0;padding:1px 6px;border-radius:6px}" +
      ".avatar-stage{text-align:center}.avatar-preview-box{width:140px;height:165px;margin:0 auto}" +
      ".status-pill{display:inline-block;padding:6px 10px;border-radius:9px;font-size:.78rem;font-weight:700;margin-top:6px}" +
      ".status-pill.ok{background:#d1fae5;color:#065f46}.status-pill.warn{background:#fef3c7;color:#92400e}" +
      ".waste-row{background:#fff;border:1px solid #dbe3ee;border-radius:10px;padding:9px;margin-bottom:8px}.waste-label{font-size:.82rem;margin-bottom:6px}" +
      ".waste-bins{display:flex;flex-wrap:wrap;gap:5px}.waste-bin-btn{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:8px;border:1.5px solid #cbd5e1;background:#fff;font-size:.75rem;font-weight:700;cursor:pointer}" +
      ".waste-bin-btn.selected{border-color:var(--bin-color);background:#eff6ff}.bin-dot{width:9px;height:9px;border-radius:50%}" +
      ".lab-alert-banner{background:#fef3c7;border:1.5px solid #f59e0b;color:#92400e;padding:9px 11px;border-radius:10px;font-size:.78rem;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:8px}" +
      ".btn-mini{padding:4px 9px;border-radius:7px;border:none;background:#2563eb;color:#fff;font-weight:700;font-size:.74rem;cursor:pointer}" +
      ".table-wrap{overflow-x:auto}.lab-table{width:100%;border-collapse:collapse;font-size:.76rem;background:#fff}.lab-table th,.lab-table td{padding:6px 7px;border-bottom:1px solid #e2e8f0;text-align:left}" +
      ".nr12-panel{border-radius:11px;padding:10px;border:1.5px solid #fca5a5;background:#fef2f2}.nr12-panel.safe{border-color:#86efac;background:#f0fdf4}" +
      ".nr12-status{font-weight:800;font-size:.78rem;margin-bottom:8px}.check-card{display:flex;align-items:flex-start;gap:8px;padding:8px;background:#fff;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:6px;font-size:.78rem;cursor:pointer}" +
      ".fives-card{display:flex;align-items:center;gap:9px;padding:9px;border:1px solid #cbd5e1;border-radius:10px;background:#fff}.fives-card.done{border-color:#86efac;background:#f0fdf4}" +
      ".fives-icon{font-size:1.3rem}.fives-body{flex:1}.fives-title{font-weight:800;font-size:.8rem}.fives-desc{font-size:.74rem;color:#475569}" +
      ".btn-ok{padding:6px 11px;border-radius:8px;border:none;background:#10b981;color:#fff;font-weight:700;font-size:.78rem}" +
      ".shelf-box{display:flex;flex-direction:column;gap:7px;background:#fff;padding:10px;border-radius:10px;border:1px solid #dbe3ee;font-size:.78rem}" +
      ".tag-ok{color:#059669;font-weight:700}.tag-bad{color:#dc2626;font-weight:700}" +
      ".layout-opt{padding:9px;border-radius:10px;border:1.5px solid #cbd5e1;font-size:.78rem;display:flex;flex-direction:column;gap:2px;background:#fff}" +
      ".layout-opt.selected-bad{border-color:#fca5a5;background:#fef2f2}.layout-opt.selected-ok{border-color:#34d399;background:#ecfdf5}" +
      ".pareto-chart-box{background:#fff;border:1px solid #dbe3ee;border-radius:10px;padding:6px}" +
      ".pareto-opt{text-align:left;padding:8px 10px;border-radius:8px;border:1.5px solid #cbd5e1;background:#fff;font-size:.78rem;cursor:pointer}.pareto-opt.selected{border-color:#2563eb;background:#eff6ff}" +
      ".m6-row{margin-bottom:8px;font-size:.78rem}.m6-row label{display:block;font-weight:700;margin-bottom:4px}";
    document.head.appendChild(s);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }

  return {
    openLab: openBuildingLab,
    closeLab: closeBuildingLab,
    refreshUI: refreshUI,
    toast: toast
  };
})();