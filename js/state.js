window.SimLab = window.SimLab || {};

(function () {
  const STORAGE_KEY = "nortemetais_simlab_twin_v1";

  const defaultState = () => ({
    squadName: "Squad Alpha",
    operatorName: "OP-01 • Aprendiz SENAI",
    avatar: {
      gender: "female",
      skinTone: "#dca37c",
      hairStyle: "wavy",
      hairColor: "#1b1918",
      outfitStyle: "harness",
      uniformColor: "#94a3b8",
      helmetColor: "#f97316",
      watch: true,
      toolBelt: true,
      badge: true,
      vest: false
    },
    fieldNotes: "",
    activeEncounterIdx: 0,
    unlockedUpTo: 0,
    activeSector: null,
    activeTool: "prancheta",
    equippedEpis: {},
    player: {
      x: 0.34,
      y: 0.62,
      targetX: 0.34,
      targetY: 0.62,
      angle: 0.6,
      walkCycle: 0
    },
    sim: null // preenchido pelo Engine a partir do cenário ativo
  });

  let state = defaultState();
  const images = {};

  function loadFromStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      state = Object.assign(defaultState(), parsed);
      state.avatar = Object.assign(defaultState().avatar, parsed.avatar || {});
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

  function preloadAssets(onUpdate) {
    const sc = window.SimLab.scenario;
    if (!sc || !Array.isArray(sc.assets)) return;
    const exts = ["png", "jpg", "jpeg", "webp"];
    sc.assets.forEach((key) => {
      let idx = 0;
      const img = new Image();
      const tryNext = () => {
        if (idx >= exts.length) return;
        img.src = `assets/${key}.${exts[idx++]}`;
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
    return Object.values(state.equippedEpis || {}).filter(Boolean).length;
  }

  function exportJsonFile() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safeSquad = (state.squadName || "squad").toLowerCase().replace(/[^a-z0-9]+/g, "_");
    a.href = url;
    a.download = `nortemetais_gemeo_${safeSquad}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function importJsonFile(file, onDone) {
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        state = Object.assign(defaultState(), parsed);
        state.avatar = Object.assign(defaultState().avatar, parsed.avatar || {});
        if (window.SimLab.Engine && window.SimLab.Engine.syncAfterLoad) {
          window.SimLab.Engine.syncAfterLoad();
        }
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
    const stops = window.SimLab.Engine ? window.SimLab.Engine.getParetoData() : [];
    const kpis = window.SimLab.Engine ? window.SimLab.Engine.computeKpis() : { oee: 0, sst: 0, fluxo: 0 };
    const header = "Squad;Operador;Disponibilidade_Pct;SST_Pct;Fluxo_Acuracidade_Pct;Causa_Parada;Categoria;Minutos_Perdidos;Ocorrencias;Pct_Acumulado\n";
    const rows = stops.length
      ? stops
      : [{ cause: "Nenhuma parada registrada", category: "-", minutes: 0, count: 0, cumPct: 0 }];

    const body = rows
      .map(
        (r) =>
          `${state.squadName};${state.operatorName};${kpis.oee};${kpis.sst};${kpis.fluxo};${r.cause};${r.category};${r.minutes.toFixed(1)};${r.count};${r.cumPct}%`
      )
      .join("\n");

    const bom = "\uFEFF";
    const blob = new Blob([bom + header + body], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nortemetais_paradas_reais_op.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function resetAll() {
    state = defaultState();
    if (window.SimLab.Engine && window.SimLab.Engine.initScenarioState) {
      window.SimLab.Engine.initScenarioState(true);
    }
    saveToStorage();
  }

  loadFromStorage();

  window.SimLab.State = {
    get: () => state,
    save: saveToStorage,
    preloadAssets,
    getAssetImage: (key) => images[key] || null,
    getEpiCount,
    exportJsonFile,
    importJsonFile,
    exportCsvFile,
    resetAll
  };
})();