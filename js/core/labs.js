window.SimLab = window.SimLab || {};

(function () {
  function getHotspots(sectorId) {
    const sc = window.SimLab.scenario;
    if (!sc || !sc.hotspots) return [];
    return (sc.hotspots[sectorId] || []).map((h) => ({
      ...h,
      done: window.SimLab.Engine ? window.SimLab.Engine.isDone(h.task) : false
    }));
  }

  function renderSectorPanel() {
    const body = document.getElementById("sectorBody");
    if (!body) return;
    const st = window.SimLab.State.get();
    const secId = st.activeSector;
    if (!secId) {
      body.innerHTML = "";
      return;
    }

    const sim = window.SimLab.Engine.S();
    let html = "";

    /* Se houver ocorrência ativa na linha, exibe no topo com prioridade */
    if (sim.activeOccurrence && window.SimLab.Tasks && window.SimLab.Tasks.occurrenceBanner) {
      html += window.SimLab.Tasks.occurrenceBanner(sim);
    }

    const hotspots = getHotspots(secId);
    hotspots.forEach((h) => {
      if (window.SimLab.Tasks && typeof window.SimLab.Tasks[h.task] === "function") {
        html += window.SimLab.Tasks[h.task](sim, h);
      }
    });

    body.innerHTML = html;
  }

  function openSector(sectorId) {
    const sc = window.SimLab.scenario;
    const sec = sc && sc.sectors ? sc.sectors[sectorId] : null;
    if (!sec) return;

    const st = window.SimLab.State.get();
    st.activeSector = sectorId;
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
    window.SimLab.State.save();

    const panel = document.getElementById("sectorPanel");
    if (panel) panel.classList.add("hidden");
    if (window.SimLab.App) window.SimLab.App.refreshHud();
  }

  function triggerHotspot(sectorId, hotspotId) {
    const panel = document.getElementById("sectorPanel");
    if (panel && panel.classList.contains("hidden")) {
      panel.classList.remove("hidden");
    }
    renderSectorPanel();
    const body = document.getElementById("sectorBody");
    const card = body && body.querySelector(`[data-task-card="${hotspotId}"]`);
    if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  window.SimLab.Labs = {
    getHotspots,
    openSector,
    closeSector,
    renderSectorPanel,
    triggerHotspot
  };
})();