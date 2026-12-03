window.SimLab = window.SimLab || {};

(function () {
  const STORAGE_KEY = "nortemetais_simlab_gta_v1";

  const defaultState = () => ({
    squadName: "Squad Alpha",
    operatorName: "OP-01 • Aprendiz SENAI",
    uniformColor: "#1e3a5f",
    helmetColor: "#f8fafc",
    fieldNotes: "",
    activeEncounterIdx: 0,
    unlockedUpTo: 0,
    completedEncounters: {},
    activeSector: null, // null = pátio externo | 'portaria' | 'prensa01' | 'almoxarifado' | 'kaizen'
    activeTool: "prancheta",
    equippedEpis: {
      capacete: false,
      oculos: false,
      auricular: false,
      luvas: false,
      botina: false
    },
    prensaChecks: {
      cortinaLuz: false,
      bimanual: false,
      bandejaOleo: false
    },
    fiveSChecks: {
      seiri: false,
      seiton: false,
      seiso: false,
      seiketsu: false,
      shitsuke: false
    },
    kaizenChecks: {
      paretoOk: false,
      ishikawaOk: false,
      plan5w2hOk: false
    },
    kpis: {
      oee: 52,
      sst: 28,
      fluxo: 40
    },
    player: {
      x: 0.34,
      y: 0.56,
      targetX: 0.34,
      targetY: 0.56,
      angle: 0,
      walkCycle: 0
    }
  });

  let state = defaultState();

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      state = Object.assign(defaultState(), parsed);
      state.equippedEpis = Object.assign(defaultState().equippedEpis, parsed.equippedEpis || {});
      state.prensaChecks = Object.assign(defaultState().prensaChecks, parsed.prensaChecks || {});
      state.fiveSChecks = Object.assign(defaultState().fiveSChecks, parsed.fiveSChecks || {});
      state.kaizenChecks = Object.assign(defaultState().kaizenChecks, parsed.kaizenChecks || {});
      state.kpis = Object.assign(defaultState().kpis, parsed.kpis || {});
      state.player = Object.assign(defaultState().player, parsed.player || {});
    } catch (e) {
      console.warn("Falha ao restaurar estado local:", e);
    }
  }

  function saveToStorage() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.warn("Falha ao salvar estado local:", e);
    }
  }

  /* Carregador resiliente de imagens em assets/ (.png, .jpg, .jpeg, .webp) */
  const images = {};
  function preloadAssets(onUpdate) {
    const exts = ["png", "jpg", "jpeg", "webp"];
    window.SimLab.DATA.assetKeys.forEach((key) => {
      let idx = 0;
      const img = new Image();
      const tryNext = () => {
        if (idx >= exts.length) return;
        img.src = `${window.SimLab.DATA.assetsBase}${key}.${exts[idx++]}`;
      };
      img.onload = () => {
        images[key] = img;
        if (typeof onUpdate === "function") onUpdate(key);
      };
      img.onerror = tryNext;
      tryNext();
    });
  }

  function getEpiCount() {
    return Object.values(state.equippedEpis).filter(Boolean).length;
  }

  function clampKpi(v) {
    return Math.max(0, Math.min(100, Math.round(v)));
  }

  function addKpiDelta(delta) {
    state.kpis.oee = clampKpi(state.kpis.oee + (delta.oee || 0));
    state.kpis.sst = clampKpi(state.kpis.sst + (delta.sst || 0));
    state.kpis.fluxo = clampKpi(state.kpis.fluxo + (delta.fluxo || 0));
    saveToStorage();
  }

  function completeEncounter(encId, toastTitle) {
    if (state.completedEncounters[encId]) return false;
    const encList = window.SimLab.DATA.encounters;
    const idx = encList.findIndex((e) => e.id === encId);
    if (idx === -1) return false;

    state.completedEncounters[encId] = true;
    const bonus = encList[idx].kpiBonus;
    addKpiDelta(bonus);

    if (idx + 1 < encList.length) {
      state.unlockedUpTo = Math.max(state.unlockedUpTo, idx + 1);
      state.activeEncounterIdx = idx + 1;
    }
    saveToStorage();

    if (window.SimLab.App && window.SimLab.App.showMissionToast) {
      window.SimLab.App.showMissionToast(
        toastTitle || encList[idx].title,
        `+${bonus.oee}% OEE  •  +${bonus.sst}% SST  •  +${bonus.fluxo}% FLUXO`
      );
    }
    return true;
  }

  function exportJsonFile() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeSquad = (state.squadName || "squad").toLowerCase().replace(/[^a-z0-9]+/g, "_");
    a.href = url;
    a.download = `nortemetais_turno_${safeSquad}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJsonFile(file, onDone) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        state = Object.assign(defaultState(), parsed);
        saveToStorage();
        if (onDone) onDone(true);
      } catch (err) {
        alert("Arquivo .JSON inválido ou corrompido.");
        if (onDone) onDone(false);
      }
    };
    reader.readAsText(file);
  }

  function exportCsvFile() {
    const rows = window.SimLab.DATA.stoppagesCsv;
    const header = "Linha;Equipamento;Motivo_Parada;Tempo_Perdido_Min;Ocorrencias\n";
    const body = rows
      .map((r) => `${r.linha};${r.equipamento};${r.motivo};${r.minutos};${r.ocorrencias}`)
      .join("\n");
    const bom = "\uFEFF";
    const blob = new Blob([bom + header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nortemetais_paradas_bloco1.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetAll() {
    state = defaultState();
    saveToStorage();
  }

  loadFromStorage();

  window.SimLab.State = {
    get: () => state,
    save: saveToStorage,
    preloadAssets,
    getAssetImage: (key) => images[key] || null,
    getEpiCount,
    addKpiDelta,
    completeEncounter,
    exportJsonFile,
    importJsonFile,
    exportCsvFile,
    resetAll
  };
})();