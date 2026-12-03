/* ==========================================================================
   NorteMetais SimLab 4.0 — Gerenciador de Estado, Avatar SVG e Exportações
   ========================================================================== */

window.SimLab = window.SimLab || {};

window.SimLab.State = (function () {
  const STORAGE_KEY = "nortemetais_simlab_v4_state";

  function createDefaultState() {
    return {
      profileReady: false,
      user: {
        name: "Aprendiz",
        squad: "Squad Alfa",
        className: "APR-2026"
      },
      avatar: {
        skin: "#d99b6c",
        hairStyle: "curto",
        hairColor: "#1e293b",
        uniform: "#1d4ed8",
        accessory: "nenhum"
      },
      currentEncounter: 1,
      unlockedEncounters: [1],
      teacherUnlocked: false,

      /* Progresso real da fábrica (Bloco 1) */
      progress: {
        selectedEpis: [],
        epiReady: false,
        wasteAssignments: {},
        wasteCompleted: false,
        diagCompleted: false,
        nr12Fixed: false,
        fiveSApplied: [],
        fiveSCompleted: false,
        ergoHeight: 72,       // Ideal: 90 a 102 cm
        ergoMat: false,
        ergoFixed: false,
        almoxZoneOrganized: false,
        layoutOptimized: false,
        layoutFixed: false,
        paretoChoice: "",
        paretoSolved: false,
        ishikawaSolved: false,
        kaizenPlan: {
          what: "",
          why: "",
          who: "",
          when: "",
          how: ""
        },
        kaizenSolved: false
      },

      /* Tarefas Híbridas (Fora do SimLab) marcadas e anotadas pela Squad */
      offlineChecks: {},
      offlineNotes: {},

      /* Posição do avatar no parque isométrico */
      playerPos: { x: 3.1, y: 7.4 },

      /* Preferências visuais */
      overlays: {
        spaghetti: false,
        alerts: true
      }
    };
  }

  let state = createDefaultState();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = deepMerge(createDefaultState(), parsed);
      }
    } catch (e) {
      console.warn("Não foi possível ler o estado salvo:", e);
    }
    return state;
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Não foi possível salvar no localStorage:", e);
    }
  }

  function resetAll() {
    state = createDefaultState();
    save();
    return state;
  }

  function deepMerge(target, source) {
    const out = Object.assign({}, target);
    if (!source || typeof source !== "object") return out;
    Object.keys(source).forEach(function (k) {
      if (
        source[k] &&
        typeof source[k] === "object" &&
        !Array.isArray(source[k]) &&
        target[k] &&
        typeof target[k] === "object"
      ) {
        out[k] = deepMerge(target[k], source[k]);
      } else {
        out[k] = source[k];
      }
    });
    return out;
  }

  /* Cálculo dos KPIs Globais da Planta em tempo real */
  function getKPIs() {
    const p = state.progress;
    let oee = 52;
    let sst = 28;
    let flow = 40;

    if (p.epiReady) { sst += 18; }
    if (p.diagCompleted) { oee += 4; }
    if (p.wasteCompleted) { sst += 12; }
    if (p.nr12Fixed) { sst += 14; oee += 3; }

    const fiveSCount = (p.fiveSApplied || []).length;
    sst += fiveSCount * 4;
    oee += fiveSCount * 2;
    flow += fiveSCount * 3;

    if (p.ergoFixed) { sst += 8; flow += 10; oee += 3; }
    if (p.almoxZoneOrganized) { flow += 15; oee += 4; }
    if (p.layoutFixed) { flow += 20; oee += 8; }
    if (p.paretoSolved) { oee += 5; }
    if (p.kaizenSolved) { oee += 11; flow += 8; }

    return {
      oee: Math.min(96, Math.round(oee)),
      sst: Math.min(100, Math.round(sst)),
      flow: Math.min(98, Math.round(flow))
    };
  }

  /* Verifica se o encontro já está desbloqueado */
  function isEncounterUnlocked(encId) {
    return state.unlockedEncounters.indexOf(encId) !== -1;
  }

  /* Tenta desbloquear encontro por código docente */
  function unlockByCode(codeRaw) {
    const code = (codeRaw || "").trim().toUpperCase();
    const enc = window.SimLab.DATA.encounters.find(function (e) {
      return e.code.toUpperCase() === code;
    });
    if (!enc) {
      return { ok: false, msg: "Código não reconhecido. Confira com o instrutor." };
    }
    if (!enc.implemented) {
      return { ok: false, msg: "Este bloco será ativado nas próximas entregas do SimLab." };
    }
    if (state.unlockedEncounters.indexOf(enc.id) === -1) {
      state.unlockedEncounters.push(enc.id);
      state.unlockedEncounters.sort(function (a, b) { return a - b; });
    }
    state.currentEncounter = enc.id;
    save();
    return { ok: true, enc: enc, msg: "Encontro " + enc.id + " (" + enc.title + ") liberado!" };
  }

  /* Liberação direta pelo Painel Docente */
  function teacherUnlockAllBlock1() {
    [1, 2, 3, 4].forEach(function (id) {
      if (state.unlockedEncounters.indexOf(id) === -1) {
        state.unlockedEncounters.push(id);
      }
    });
    state.unlockedEncounters.sort(function (a, b) { return a - b; });
    save();
  }

  /* Contagem de tarefas da Prancheta do Encontro Atual */
  function getEncounterProgress(encId) {
    const enc = window.SimLab.DATA.encounters.find(function (e) { return e.id === encId; });
    if (!enc) return { done: 0, total: 0 };
    let done = 0;
    const total = enc.offlineTasks.length + enc.simTasks.length;

    enc.offlineTasks.forEach(function (t) {
      if (state.offlineChecks[t.id]) done++;
    });
    enc.simTasks.forEach(function (t) {
      if (state.progress[t.checkKey]) done++;
    });
    return { done: done, total: total };
  }

  /* Renderiza o SVG do Avatar (reflete customização + EPIs equipados!) */
  function renderAvatarSVG(customAvatar, hasEpiOverride) {
    const av = customAvatar || state.avatar;
    const hasEpi = typeof hasEpiOverride === "boolean" ? hasEpiOverride : state.progress.epiReady;
    const selectedEpis = state.progress.selectedEpis || [];
    const hasHelmet = hasEpi || selectedEpis.indexOf("capacete") !== -1;
    const hasSafetyGlasses = hasEpi || selectedEpis.indexOf("oculos") !== -1;
    const hasEar = hasEpi || selectedEpis.indexOf("protetor") !== -1;
    const hasGloves = hasEpi || selectedEpis.indexOf("luva") !== -1;
    const hasBoots = hasEpi || selectedEpis.indexOf("bota") !== -1;

    let hairBack = "";
    let hairFront = "";

    if (av.hairStyle === "longo") {
      hairBack = '<rect x="52" y="36" width="56" height="54" rx="22" fill="' + av.hairColor + '"/>';
      hairFront = '<path d="M55 46 Q80 20 105 46 Q92 34 80 35 Q68 34 55 46 Z" fill="' + av.hairColor + '"/>';
    } else if (av.hairStyle === "cacheado") {
      hairBack = '<circle cx="58" cy="44" r="13" fill="' + av.hairColor + '"/><circle cx="102" cy="44" r="13" fill="' + av.hairColor + '"/><circle cx="65" cy="30" r="13" fill="' + av.hairColor + '"/><circle cx="95" cy="30" r="13" fill="' + av.hairColor + '"/><circle cx="80" cy="26" r="14" fill="' + av.hairColor + '"/>';
    } else if (av.hairStyle === "coque") {
      hairBack = '<circle cx="80" cy="18" r="12" fill="' + av.hairColor + '"/>';
      hairFront = '<path d="M56 44 Q80 22 104 44 Q90 34 80 34 Q70 34 56 44 Z" fill="' + av.hairColor + '"/>';
    } else if (av.hairStyle === "curto") {
      hairFront = '<path d="M56 44 Q60 22 80 22 Q100 22 104 44 Q94 34 80 35 Q66 34 56 44 Z" fill="' + av.hairColor + '"/>';
    }

    const glassesSVG = hasSafetyGlasses
      ? '<rect x="61" y="47" width="16" height="10" rx="4" fill="rgba(56,189,248,0.35)" stroke="#0284c7" stroke-width="2.2"/><rect x="83" y="47" width="16" height="10" rx="4" fill="rgba(56,189,248,0.35)" stroke="#0284c7" stroke-width="2.2"/><line x1="77" y1="51" x2="83" y2="51" stroke="#0284c7" stroke-width="2.2"/>'
      : av.accessory === "oculos"
        ? '<rect x="63" y="48" width="13" height="9" rx="3" fill="rgba(255,255,255,0.3)" stroke="#0f172a" stroke-width="2"/><rect x="84" y="48" width="13" height="9" rx="3" fill="rgba(255,255,255,0.3)" stroke="#0f172a" stroke-width="2"/><line x1="76" y1="52" x2="84" y2="52" stroke="#0f172a" stroke-width="2"/>'
        : "";

    const helmetSVG = hasHelmet
      ? '<path d="M52 40 Q54 14 80 14 Q106 14 108 40 Z" fill="#facc15" stroke="#ca8a04" stroke-width="2"/><rect x="47" y="37" width="66" height="7" rx="3.5" fill="#eab308" stroke="#ca8a04" stroke-width="1.5"/><rect x="74" y="16" width="12" height="20" rx="4" fill="#fef08a" opacity="0.65"/>'
      : "";

    const earSVG = hasEar
      ? '<rect x="49" y="45" width="7" height="15" rx="3.5" fill="#ef4444" stroke="#991b1b" stroke-width="1.5"/><rect x="104" y="45" width="7" height="15" rx="3.5" fill="#ef4444" stroke="#991b1b" stroke-width="1.5"/>'
      : av.accessory === "fone"
        ? '<path d="M64 84 Q80 94 96 84" fill="none" stroke="#f97316" stroke-width="4" stroke-linecap="round"/>'
        : "";

    const badgeSVG = av.accessory === "cracha" || hasEpi
      ? '<rect x="84" y="96" width="14" height="17" rx="2.5" fill="#fff" stroke="#cbd5e1" stroke-width="1.2"/><rect x="87" y="99" width="8" height="5" rx="1" fill="#2563eb"/><line x1="87" y1="107" x2="95" y2="107" stroke="#94a3b8" stroke-width="1.5"/>'
      : "";

    const vestSVG = hasEpi
      ? '<path d="M58 84 L70 84 L74 134 L56 134 Z" fill="#84cc16" opacity="0.88"/><path d="M102 84 L90 84 L86 134 L104 134 Z" fill="#84cc16" opacity="0.88"/><rect x="57" y="114" width="16" height="5" fill="#fef08a"/><rect x="87" y="114" width="16" height="5" fill="#fef08a"/>'
      : "";

    const handColor = hasGloves ? "#f97316" : av.skin;
    const bootColor = hasBoots ? "#1e293b" : "#475569";

    return (
      '<svg viewBox="0 0 160 195" xmlns="http://www.w3.org/2000/svg">' +
      '<ellipse cx="80" cy="182" rx="38" ry="8" fill="rgba(15,23,42,0.14)"/>' +
      hairBack +
      /* Pernas */
      '<rect x="61" y="132" width="16" height="38" rx="7" fill="#334155"/>' +
      '<rect x="83" y="132" width="16" height="38" rx="7" fill="#334155"/>' +
      /* Botas */
      '<rect x="57" y="164" width="22" height="14" rx="6" fill="' + bootColor + '"/>' +
      '<rect x="81" y="164" width="22" height="14" rx="6" fill="' + bootColor + '"/>' +
      (hasBoots ? '<rect x="57" y="172" width="22" height="4" rx="2" fill="#facc15"/><rect x="81" y="172" width="22" height="4" rx="2" fill="#facc15"/>' : "") +
      /* Braços */
      '<rect x="38" y="88" width="16" height="44" rx="8" fill="' + av.uniform + '"/>' +
      '<rect x="106" y="88" width="16" height="44" rx="8" fill="' + av.uniform + '"/>' +
      '<circle cx="46" cy="134" r="8" fill="' + handColor + '"/>' +
      '<circle cx="114" cy="134" r="8" fill="' + handColor + '"/>' +
      /* Tronco / Uniforme */
      '<rect x="54" y="82" width="52" height="56" rx="14" fill="' + av.uniform + '"/>' +
      vestSVG +
      badgeSVG +
      /* Pescoço e Cabeça */
      '<rect x="72" y="70" width="16" height="16" rx="6" fill="' + av.skin + '"/>' +
      '<circle cx="80" cy="52" r="24" fill="' + av.skin + '"/>' +
      (!hasHelmet ? hairFront : "") +
      /* Olhos e Sorriso */
      '<circle cx="71" cy="52" r="3" fill="#0f172a"/>' +
      '<circle cx="89" cy="52" r="3" fill="#0f172a"/>' +
      '<path d="M72 62 Q80 68 88 62" fill="none" stroke="#7c2d12" stroke-width="2.4" stroke-linecap="round"/>' +
      glassesSVG +
      earSVG +
      helmetSVG +
      "</svg>"
    );
  }

  /* Exporta o turno completo em .JSON */
  function exportJSON() {
    const payload = {
      app: "NorteMetais SimLab 4.0",
      exportedAt: new Date().toISOString(),
      state: state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    triggerDownload(blob, "turno_" + slugify(state.user.squad) + ".json");
  }

  /* Importa turno .JSON */
  function importJSONFile(file, callback) {
    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const parsed = JSON.parse(ev.target.result);
        const incoming = parsed.state ? parsed.state : parsed;
        state = deepMerge(createDefaultState(), incoming);
        state.profileReady = true;
        save();
        callback(true, "Turno carregado com sucesso!");
      } catch (e) {
        callback(false, "Arquivo JSON inválido.");
      }
    };
    reader.readAsText(file);
  }

  /* Exporta tabela de paradas da planta em .CSV (pronta para Excel / Pareto offline) */
  function exportStoppagesCSV() {
    const rows = [
      ["ID", "Linha", "Maquina", "Causa_da_Parada", "Categoria_6M", "Frequencia_Semana", "Minutos_Parados"]
    ];
    window.SimLab.DATA.stoppageRecords.forEach(function (r) {
      rows.push([r.id, r.line, r.machine, r.cause, r.category, r.freq, r.minutes]);
    });
    const csvContent = "\uFEFF" + rows.map(function (row) {
      return row.map(function (cell) {
        return '"' + String(cell).replace(/"/g, '""') + '"';
      }).join(";");
    }).join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    triggerDownload(blob, "paradas_nortemetais_" + slugify(state.user.squad) + ".csv");
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function slugify(str) {
    return (str || "squad").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "squad";
  }

  return {
    load: load,
    save: save,
    resetAll: resetAll,
    get: function () { return state; },
    getKPIs: getKPIs,
    isEncounterUnlocked: isEncounterUnlocked,
    unlockByCode: unlockByCode,
    teacherUnlockAllBlock1: teacherUnlockAllBlock1,
    getEncounterProgress: getEncounterProgress,
    renderAvatarSVG: renderAvatarSVG,
    exportJSON: exportJSON,
    importJSONFile: importJSONFile,
    exportStoppagesCSV: exportStoppagesCSV
  };
})();