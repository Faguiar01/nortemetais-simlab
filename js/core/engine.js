window.SimLab = window.SimLab || {};
window.SimLab.Scenarios = window.SimLab.Scenarios || {};

(function () {
  const registry = {};

  function defaultSimData(sc) {
    return {
      scenarioId: sc ? sc.id : "metal",
      shiftMinutes: 0,
      lineSpeed: 1.0,
      lineRunning: false,
      lineStopped: false,
      stopReason: "",
      opReleased: false,
      opCalcAccuracy: 0,
      opInputs: {},
      epiValidated: false,
      epiScore: 0,
      epiFeedback: "",
      kitBatchesReady: 0,
      kitBatchesSupplied: 0,
      kitAccuracy: 0,
      kitHasWrongComponent: false,
      kitPicked: {},
      buffers: { p1: 0, p2: 0 },
      producedQty: 0,
      reworkQty: 0,
      stops: [], // { cause, category, minutes, count }
      triggeredOccurrences: {},
      activeOccurrence: null,
      occurrenceChoices: [],
      occurrenceSstDelta: 0,
      qualityValidated: false,
      qualityScore: 0,
      qualityDecisions: {},
      wasteValidated: false,
      wasteScore: 0,
      wasteChoices: {},
      kaizenCompleted: false,
      kaizenChoices: { paretoCause: "", ishikawaM: "", plan5w2h: false }
    };
  }

  function S() {
    const st = window.SimLab.State.get();
    if (!st.sim || st.sim.scenarioId !== (window.SimLab.scenario && window.SimLab.scenario.id)) {
      st.sim = defaultSimData(window.SimLab.scenario);
    }
    return st.sim;
  }

  function initScenarioState(forceReset) {
    const st = window.SimLab.State.get();
    if (forceReset || !st.sim) {
      st.sim = defaultSimData(window.SimLab.scenario);
      st.equippedEpis = {};
      st.activeEncounterIdx = 0;
      st.unlockedUpTo = 0;
    }
    window.SimLab.State.save();
  }

  function syncAfterLoad() {
    S();
  }

  function register(scenarioObj) {
    registry[scenarioObj.id] = scenarioObj;
    window.SimLab.scenario = scenarioObj;
    /* Compatibilidade direta com o park_iso.js */
    window.SimLab.DATA = {
      assetsBase: "assets/",
      assetKeys: scenarioObj.assets,
      sectors: scenarioObj.sectors,
      encounters: scenarioObj.stages,
      epis: scenarioObj.epis,
      tools: scenarioObj.tools
    };
    initScenarioState(false);
  }

  function recordStop(cause, category, minutes) {
    const sim = S();
    const existing = sim.stops.find((x) => x.cause === cause);
    if (existing) {
      existing.minutes += minutes;
      existing.count += 1;
    } else {
      sim.stops.push({ cause, category, minutes, count: 1 });
    }
  }

  function addStopMinutesToCurrent(cause, category, dtMin) {
    const sim = S();
    const existing = sim.stops.find((x) => x.cause === cause);
    if (existing) {
      existing.minutes += dtMin;
    } else {
      sim.stops.push({ cause, category, minutes: dtMin, count: 1 });
    }
  }

  function advanceStage(stageIndex) {
    const st = window.SimLab.State.get();
    const maxIdx = (window.SimLab.scenario.stages || []).length - 1;
    const next = Math.min(maxIdx, stageIndex);
    st.unlockedUpTo = Math.max(st.unlockedUpTo, next);
    st.activeEncounterIdx = next;
    window.SimLab.State.save();
  }

  /* ===== LOOP EM TEMPO REAL DA LINHA (GÊMEO DIGITAL) ===== */
  let lastUiSync = 0;
  function tick(dtSec) {
    const sc = window.SimLab.scenario;
    if (!sc) return;
    const sim = S();
    const targetQty = sc.order.targetQty;

    if (!sim.opReleased || sim.producedQty >= targetQty || sim.activeOccurrence) {
      return;
    }

    const dtMin = dtSec * 0.45 * (sim.lineSpeed || 1.0);
    sim.shiftMinutes += dtMin;

    /* Verifica ocorrências aleatórias/gatilho durante a operação da linha */
    if (sim.lineRunning && Array.isArray(sc.occurrences)) {
      for (const occ of sc.occurrences) {
        if (!sim.triggeredOccurrences[occ.id] && sim.producedQty >= occ.triggerAtQty) {
          sim.triggeredOccurrences[occ.id] = true;
          sim.activeOccurrence = occ;
          sim.lineStopped = true;
          sim.stopReason = `OCORRÊNCIA: ${occ.title}`;
          window.SimLab.State.save();
          if (window.SimLab.App) {
            window.SimLab.App.showMissionToast("⚠️ OCORRÊNCIA NA LINHA", occ.title);
            window.SimLab.App.refreshHud();
          }
          if (window.SimLab.Labs && window.SimLab.State.get().activeSector) {
            window.SimLab.Labs.renderSectorPanel();
          }
          return;
        }
      }
    }

    if (!sim.lineRunning) return;

    /* Verifica abastecimento dos dois postos */
    if (sim.buffers.p1 <= 0 || sim.buffers.p2 <= 0) {
      if (!sim.lineStopped) {
        sim.lineStopped = true;
        sim.stopReason =
          sim.buffers.p1 <= 0
            ? "Falta de chapa estampada no Posto 01"
            : "Falta de kit fixadores M8 no Posto 02";
        recordStop(sim.stopReason, "Logística / Abastecimento", 0.5);
        if (window.SimLab.App) {
          window.SimLab.App.showMissionToast("🚨 LINHA PARADA", sim.stopReason);
        }
      }
      addStopMinutesToCurrent(sim.stopReason, "Logística / Abastecimento", dtMin);
    } else {
      sim.lineStopped = false;
      sim.stopReason = "";

      /* Ritmo: 1 peça completa a cada 1.1 min de turno */
      const piecesDelta = dtMin / 1.1;
      const actualDelta = Math.min(piecesDelta, sim.buffers.p1, sim.buffers.p2, targetQty - sim.producedQty);
      sim.buffers.p1 = Math.max(0, sim.buffers.p1 - actualDelta);
      sim.buffers.p2 = Math.max(0, sim.buffers.p2 - actualDelta);
      sim.producedQty = Math.min(targetQty, sim.producedQty + actualDelta);

      if (sim.producedQty >= targetQty) {
        sim.lineRunning = false;
        advanceStage(4); // libera Qualidade
        if (window.SimLab.App) {
          window.SimLab.App.showMissionToast("✅ LOTE DA OP CONCLUÍDO", "40/40 peças produzidas! Siga para Inspeção de Qualidade.");
        }
      }
    }

    lastUiSync += dtSec;
    if (lastUiSync >= 0.5) {
      lastUiSync = 0;
      window.SimLab.State.save();
      if (window.SimLab.App) window.SimLab.App.refreshHud();
      const activeSec = window.SimLab.State.get().activeSector;
      if (activeSec === "prensa01" && window.SimLab.Tasks && window.SimLab.Tasks.updateLiveSupplyWidgets) {
        window.SimLab.Tasks.updateLiveSupplyWidgets();
      }
    }
  }

  function resolveOccurrence(optionIndex) {
    const sim = S();
    const occ = sim.activeOccurrence;
    if (!occ) return;
    const opt = occ.options[optionIndex];
    if (!opt) return;

    if (opt.stopMinutes > 0) {
      sim.shiftMinutes += opt.stopMinutes;
      recordStop(opt.stopCause, opt.category, opt.stopMinutes);
    }
    sim.occurrenceSstDelta += opt.sstDelta || 0;
    sim.reworkQty += opt.reworkAdd || 0;
    sim.occurrenceChoices.push({
      occurrence: occ.title,
      chosen: opt.label,
      ethical: opt.sstDelta >= 0
    });

    sim.activeOccurrence = null;
    sim.lineStopped = false;
    sim.stopReason = "";
    window.SimLab.State.save();

    if (window.SimLab.App) {
      window.SimLab.App.showMissionToast("DECISÃO REGISTRADA", opt.feedback);
      window.SimLab.App.refreshHud();
    }
    if (window.SimLab.Labs) window.SimLab.Labs.renderSectorPanel();
  }

  function isDone(taskId) {
    const sim = S();
    const sc = window.SimLab.scenario;
    if (taskId === "epiSelect") return Boolean(sim.epiValidated);
    if (taskId === "order") return Boolean(sim.opReleased);
    if (taskId === "kitting") return sim.kitBatchesReady >= 2 || sim.kitBatchesSupplied >= 2;
    if (taskId === "supply") return Boolean(sc && sim.producedQty >= sc.order.targetQty);
    if (taskId === "quality") return Boolean(sim.qualityValidated);
    if (taskId === "waste") return Boolean(sim.wasteValidated);
    if (taskId === "kaizen") return Boolean(sim.kaizenCompleted);
    return false;
  }

  /* ===== KPIs 100% CALCULADOS (ZERO BÔNUS FIXO) ===== */
  function computeKpis() {
    const sim = S();
    const totalStopMin = sim.stops.reduce((acc, s) => acc + s.minutes, 0);
    const totalTime = Math.max(1, sim.shiftMinutes);

    /* 1. Disponibilidade Operacional Real */
    const availability =
      sim.shiftMinutes < 0.5
        ? 100
        : Math.max(0, Math.min(100, Math.round(((totalTime - totalStopMin) / totalTime) * 100)));

    /* 2. Conformidade SST Real (EPIs corretos - distratores + decisões éticas) */
    const st = window.SimLab.State.get();
    let sstBase = sim.epiValidated ? sim.epiScore : Math.round((window.SimLab.State.getEpiCount() / 5) * 60);
    if (st.activeSector === "prensa01" && !sim.epiValidated) {
      sstBase = Math.max(0, sstBase - 25); // penalidade por entrar na fábrica sem validar EPIs
    }
    const sst = Math.max(0, Math.min(100, Math.round(sstBase + sim.occurrenceSstDelta)));

    /* 3. Fluxo & Acuracidade de Processo (OP + Kitting + Qualidade + CONAMA) */
    const metrics = [];
    if (sim.opReleased) metrics.push(sim.opCalcAccuracy);
    if (sim.kitBatchesReady > 0 || sim.kitBatchesSupplied > 0) metrics.push(sim.kitAccuracy);
    if (sim.qualityValidated) metrics.push(sim.qualityScore);
    if (sim.wasteValidated) metrics.push(sim.wasteScore);

    const fluxo = metrics.length
      ? Math.round(metrics.reduce((a, b) => a + b, 0) / metrics.length)
      : 0;

    return { oee: availability, sst, fluxo };
  }

  /* ===== PARETO GERADO DINAMICAMENTE PELAS PARADAS DO TURNO ===== */
  function getParetoData() {
    const sim = S();
    const list = sim.stops.map((s) => ({ ...s }));
    if (list.length === 0) {
      list.push({
        cause: "Microparada troca de bobina / setup padrão",
        category: "Setup",
        minutes: 4.0,
        count: 1
      });
    }
    list.sort((a, b) => b.minutes - a.minutes);
    const total = list.reduce((acc, s) => acc + s.minutes, 0) || 1;
    let cum = 0;
    return list.map((item) => {
      const pct = Math.round((item.minutes / total) * 100);
      cum = Math.min(100, cum + pct);
      return { ...item, pct, cumPct: cum };
    });
  }

  window.SimLab.Scenarios.register = register;
  window.SimLab.Scenarios.get = (id) => registry[id];

  window.SimLab.Engine = {
    S,
    initScenarioState,
    syncAfterLoad,
    tick,
    recordStop,
    resolveOccurrence,
    advanceStage,
    isDone,
    computeKpis,
    getParetoData
  };
})();