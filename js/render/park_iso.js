window.SimLab = window.SimLab || {};

(function () {
  const keys = {};
  let canvas = null;
  let ctx = null;
  let radar = null;
  let rctx = null;
  let lastTs = 0;

  let nearestSectorId = null;
  let nearestInteriorAction = null;
  let pendingHotspotId = null;
  let pendingEnterSectorId = null;

  const doorTransition = {
    active: false,
    phase: "idle",
    alpha: 0,
    label: "",
    onMidpoint: null
  };

  function startDoorTransition(label, onMidpoint) {
    if (doorTransition.active) return;
    doorTransition.active = true;
    doorTransition.phase = "out";
    doorTransition.alpha = 0;
    doorTransition.label = label;
    doorTransition.onMidpoint = onMidpoint;
  }

  function updateTransition(dt) {
    if (!doorTransition.active) return;
    const speed = 3.8;
    if (doorTransition.phase === "out") {
      doorTransition.alpha = Math.min(1, doorTransition.alpha + dt * speed);
      if (doorTransition.alpha >= 1) {
        if (typeof doorTransition.onMidpoint === "function") doorTransition.onMidpoint();
        doorTransition.phase = "in";
      }
    } else if (doorTransition.phase === "in") {
      doorTransition.alpha = Math.max(0, doorTransition.alpha - dt * speed);
      if (doorTransition.alpha <= 0) {
        doorTransition.active = false;
        doorTransition.phase = "idle";
      }
    }
  }

  function resolveWalkablePos(sec, nx, ny) {
    const bounds =
      sec && sec.walkBounds ? sec.walkBounds : { minX: 0.14, maxX: 0.86, minY: 0.50, maxY: 0.88 };
    let x = Math.max(bounds.minX, Math.min(bounds.maxX, nx));
    let y = Math.max(bounds.minY, Math.min(bounds.maxY, ny));

    if (sec && Array.isArray(sec.obstacles)) {
      sec.obstacles.forEach((ob) => {
        const dx = (x - ob.x) / ob.rx;
        const dy = (y - ob.y) / ob.ry;
        const dist = Math.hypot(dx, dy);
        if (dist < 1.0) {
          const safeDist = Math.max(dist, 0.001);
          x = Math.max(bounds.minX, Math.min(bounds.maxX, ob.x + (dx / safeDist) * ob.rx));
          y = Math.max(bounds.minY, Math.min(bounds.maxY, ob.y + (dy / safeDist) * ob.ry));
        }
      });
    }
    return { x, y };
  }

  function enterSector(sectorId) {
    const sec = window.SimLab.DATA.sectors[sectorId];
    if (!sec) return;
    startDoorTransition(`ENTRANDO // ${sec.name.toUpperCase()}`, () => {
      pendingHotspotId = null;
      pendingEnterSectorId = null;
      window.SimLab.Labs.openSector(sectorId);
      const state = window.SimLab.State.get();
      const spawn = sec.interiorSpawn || { x: 0.36, y: 0.80 };
      const safe = resolveWalkablePos(sec, spawn.x, spawn.y);
      state.player.x = safe.x;
      state.player.y = safe.y;
      state.player.targetX = safe.x;
      state.player.targetY = safe.y;
      state.player.angle = -0.35;
      window.SimLab.State.save();
    });
  }

  function exitSector() {
    const state = window.SimLab.State.get();
    const prevSec = state.activeSector ? window.SimLab.DATA.sectors[state.activeSector] : null;
    startDoorTransition("RETORNANDO AO PÁTIO EXTERNO", () => {
      pendingHotspotId = null;
      window.SimLab.Labs.closeSector();
      if (prevSec) {
        const exitX = Math.max(0.10, Math.min(0.90, prevSec.x));
        const exitY = Math.max(0.16, Math.min(0.88, prevSec.y + 0.045));
        state.player.x = exitX;
        state.player.y = exitY;
        state.player.targetX = exitX;
        state.player.targetY = exitY;
        state.player.angle = Math.PI * 0.5;
        window.SimLab.State.save();
      }
    });
  }

  function setupListeners() {
    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      keys[e.key.toLowerCase()] = true;
    });
    window.addEventListener("keyup", (e) => {
      keys[e.key.toLowerCase()] = false;
    });

    canvas.addEventListener("click", (e) => {
      if (doorTransition.active) return;
      const state = window.SimLab.State.get();
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      if (state.activeSector) {
        const sec = window.SimLab.DATA.sectors[state.activeSector];
        const img = window.SimLab.State.getAssetImage(state.activeSector);
        const drawerShift = rect.width > 900 ? 395 : 0;
        const vp = getCoverRect(rect.width, rect.height, img, drawerShift);

        const hotspots = window.SimLab.Labs.getHotspots(state.activeSector);
        for (const hs of hotspots) {
          const hx = vp.x + hs.x * vp.w;
          const hy = vp.y + hs.y * vp.h;
          if (Math.hypot(cx - hx, cy - hy) <= 38) {
            const tx = hs.standX !== undefined ? hs.standX : hs.x;
            const ty = hs.standY !== undefined ? hs.standY : hs.y + 0.12;
            const safe = resolveWalkablePos(sec, tx, ty);
            state.player.targetX = safe.x;
            state.player.targetY = safe.y;
            pendingHotspotId = hs.id;
            return;
          }
        }

        if (sec && sec.interiorExit) {
          const ex = vp.x + sec.interiorExit.x * vp.w;
          const ey = vp.y + sec.interiorExit.y * vp.h;
          if (Math.hypot(cx - ex, cy - ey) <= 44) {
            exitSector();
            return;
          }
        }

        const safe = resolveWalkablePos(sec, (cx - vp.x) / vp.w, (cy - vp.y) / vp.h);
        pendingHotspotId = null;
        state.player.targetX = safe.x;
        state.player.targetY = safe.y;
        return;
      }

      const vp = getCoverRect(rect.width, rect.height, window.SimLab.State.getAssetImage("patio"));
      const nx = Math.max(0.08, Math.min(0.92, (cx - vp.x) / vp.w));
      const ny = Math.max(0.14, Math.min(0.90, (cy - vp.y) / vp.h));

      let clickedSector = null;
      Object.values(window.SimLab.DATA.sectors).forEach((sec) => {
        const sx = vp.x + sec.x * vp.w;
        const sy = vp.y + sec.y * vp.h;
        if (Math.hypot(cx - sx, cy - sy) <= 42) clickedSector = sec;
      });

      if (clickedSector) {
        state.player.targetX = clickedSector.x;
        state.player.targetY = clickedSector.y;
        pendingEnterSectorId = clickedSector.id;
      } else {
        pendingEnterSectorId = null;
        state.player.targetX = nx;
        state.player.targetY = ny;
      }
    });
  }

  function resizeCanvases() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function getCoverRect(cw, ch, img, shiftLeftPx) {
    const shift = shiftLeftPx || 0;
    const availW = Math.max(320, cw - shift);
    const iw = img && img.naturalWidth ? img.naturalWidth : 1600;
    const ih = img && img.naturalHeight ? img.naturalHeight : 900;
    const scale = Math.max(availW / iw, ch / ih);
    const w = iw * scale;
    const h = ih * scale;
    return { x: (availW - w) * 0.5, y: (ch - h) * 0.5, w, h };
  }

  function movePlayer(dt, sec, bounds, speed) {
    const state = window.SimLab.State.get();
    const p = state.player;
    let vx = 0;
    let vy = 0;

    if (keys["w"] || keys["arrowup"]) vy -= 1;
    if (keys["s"] || keys["arrowdown"]) vy += 1;
    if (keys["a"] || keys["arrowleft"]) vx -= 1;
    if (keys["d"] || keys["arrowright"]) vx += 1;

    if (vx !== 0 || vy !== 0) {
      pendingHotspotId = null;
      pendingEnterSectorId = null;
      const len = Math.hypot(vx, vy);
      vx /= len;
      vy /= len;
      const nextX = p.x + vx * speed * dt;
      const nextY = p.y + vy * speed * dt;
      if (sec) {
        const safe = resolveWalkablePos(sec, nextX, nextY);
        p.x = safe.x;
        p.y = safe.y;
      } else {
        p.x = Math.max(bounds.minX, Math.min(bounds.maxX, nextX));
        p.y = Math.max(bounds.minY, Math.min(bounds.maxY, nextY));
      }
      p.targetX = p.x;
      p.targetY = p.y;
      p.angle = Math.atan2(vy, vx);
      p.walkCycle += dt * 10.5;
    } else {
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.005) {
        const step = Math.min(dist, speed * dt);
        const nextX = p.x + (dx / dist) * step;
        const nextY = p.y + (dy / dist) * step;
        if (sec) {
          const safe = resolveWalkablePos(sec, nextX, nextY);
          p.x = safe.x;
          p.y = safe.y;
        } else {
          p.x = nextX;
          p.y = nextY;
        }
        p.angle = Math.atan2(dy, dx);
        p.walkCycle += dt * 10.5;
      } else {
        p.walkCycle = 0;
      }
    }
  }

  function updateSimulation(dt) {
    /* Avança o motor do Gêmeo Digital em tempo real */
    if (window.SimLab.Engine) {
      window.SimLab.Engine.tick(dt);
    }

    updateTransition(dt);
    if (doorTransition.active) return;

    const state = window.SimLab.State.get();
    const p = state.player;

    if (state.activeSector) {
      nearestSectorId = null;
      const sec = window.SimLab.DATA.sectors[state.activeSector];
      const bounds =
        sec && sec.walkBounds ? sec.walkBounds : { minX: 0.14, maxX: 0.86, minY: 0.50, maxY: 0.88 };
      movePlayer(dt, sec, bounds, 0.24);

      if (pendingHotspotId) {
        const hsList = window.SimLab.Labs.getHotspots(state.activeSector);
        const targetHs = hsList.find((h) => h.id === pendingHotspotId);
        if (targetHs) {
          const checkX = targetHs.standX !== undefined ? targetHs.standX : targetHs.x;
          const checkY = targetHs.standY !== undefined ? targetHs.standY : targetHs.y;
          if (Math.hypot(p.x - checkX, p.y - checkY) < 0.06 || Math.hypot(p.x - targetHs.x, p.y - targetHs.y) < 0.22) {
            const idToRun = pendingHotspotId;
            pendingHotspotId = null;
            window.SimLab.Labs.triggerHotspot(state.activeSector, idToRun);
          }
        }
      }

      let foundAction = null;
      if (sec && sec.interiorExit && Math.hypot(p.x - sec.interiorExit.x, p.y - sec.interiorExit.y) < 0.12) {
        foundAction = { type: "exit", id: "exit", label: "Sair pela porta para o Pátio" };
      }

      if (!foundAction) {
        const hotspots = window.SimLab.Labs.getHotspots(state.activeSector);
        let minD = 0.22;
        hotspots.forEach((hs) => {
          const d = Math.hypot(p.x - hs.x, p.y - hs.y);
          if (d < minD) {
            minD = d;
            foundAction = { type: "hotspot", id: hs.id, label: hs.label };
          }
        });
      }

      nearestInteriorAction = foundAction;
      updatePromptUI(foundAction ? foundAction.label : null);
      return;
    }

    nearestInteriorAction = null;
    movePlayer(dt, null, { minX: 0.08, maxX: 0.92, minY: 0.14, maxY: 0.90 }, 0.22);

    if (pendingEnterSectorId) {
      const targetSec = window.SimLab.DATA.sectors[pendingEnterSectorId];
      if (targetSec && Math.hypot(p.x - targetSec.x, p.y - targetSec.y) < 0.055) {
        const id = pendingEnterSectorId;
        pendingEnterSectorId = null;
        enterSector(id);
        return;
      }
    }

    let found = null;
    let minDist = 0.085;
    Object.values(window.SimLab.DATA.sectors).forEach((sec) => {
      const d = Math.hypot(p.x - sec.x, p.y - sec.y);
      if (d < minDist) {
        minDist = d;
        found = sec;
      }
    });

    nearestSectorId = found ? found.id : null;
    updatePromptUI(found ? found.prompt : null);
  }

  function updatePromptUI(text) {
    const promptEl = document.getElementById("actionPrompt");
    const textEl = document.getElementById("actionPromptText");
    if (!promptEl || !textEl) return;
    if (text) {
      promptEl.classList.remove("hidden");
      textEl.textContent = text;
    } else {
      promptEl.classList.add("hidden");
    }
  }

  function triggerPrimaryAction() {
    if (doorTransition.active) return;
    const state = window.SimLab.State.get();
    if (state.activeSector) {
      if (nearestInteriorAction) {
        if (nearestInteriorAction.type === "exit") exitSector();
        else if (nearestInteriorAction.type === "hotspot") {
          window.SimLab.Labs.triggerHotspot(state.activeSector, nearestInteriorAction.id);
        }
      }
      return;
    }
    if (nearestSectorId) enterSector(nearestSectorId);
  }

  function drawExteriorYard(cw, ch, timeSec) {
    const state = window.SimLab.State.get();
    const img = window.SimLab.State.getAssetImage("patio");
    const vp = getCoverRect(cw, ch, img);

    if (img) ctx.drawImage(img, vp.x, vp.y, vp.w, vp.h);
    else {
      ctx.fillStyle = "#161b22";
      ctx.fillRect(0, 0, cw, ch);
    }

    const toScreen = (nx, ny) => ({ x: vp.x + nx * vp.w, y: vp.y + ny * vp.h });
    const enc = window.SimLab.DATA.encounters[state.activeEncounterIdx];
    const targetSec = enc ? window.SimLab.DATA.sectors[enc.targetSector] : null;
    const pPos = toScreen(state.player.x, state.player.y);

    if (targetSec) {
      const tPos = toScreen(targetSec.x, targetSec.y);
      ctx.save();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.68)";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -timeSec * 36;
      ctx.beginPath();
      ctx.moveTo(pPos.x, pPos.y);
      ctx.lineTo(tPos.x, tPos.y);
      ctx.stroke();
      ctx.restore();
    }

    Object.values(window.SimLab.DATA.sectors).forEach((sec) => {
      const pos = toScreen(sec.x, sec.y);
      const isTarget = targetSec && targetSec.id === sec.id;
      const isNear = nearestSectorId === sec.id;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4);
      const rx = (isTarget ? 30 : 23) + pulse * 4;
      const ry = rx * 0.52;

      ctx.save();
      ctx.strokeStyle = isTarget ? "#22d3ee" : sec.color;
      ctx.lineWidth = isNear ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const label = isNear ? `[E] ${sec.name}` : sec.name;
      ctx.font = "700 11px Segoe UI, sans-serif";
      const tw = ctx.measureText(label).width + 16;
      ctx.fillStyle = isNear ? "rgba(8, 145, 178, 0.94)" : "rgba(11, 15, 22, 0.88)";
      ctx.beginPath();
      ctx.roundRect(pos.x - tw / 2, pos.y - 42, tw, 22, 3);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(label, pos.x, pos.y - 27);
      ctx.restore();
    });

    const depthFactor = 0.78 + state.player.y * 0.42;
    window.SimLab.AvatarRenderer.drawWorldCharacter(ctx, pPos.x, pPos.y, state, timeSec, vp.h * 0.105 * depthFactor);
  }

  function drawInteriorSector(cw, ch, timeSec) {
    const state = window.SimLab.State.get();
    const sectorId = state.activeSector;
    const sec = window.SimLab.DATA.sectors[sectorId];
    const img = window.SimLab.State.getAssetImage(sectorId);
    const drawerShift = cw > 900 ? 395 : 0;
    const vp = getCoverRect(cw, ch, img, drawerShift);

    ctx.fillStyle = "#090d14";
    ctx.fillRect(0, 0, cw, ch);
    if (img) ctx.drawImage(img, vp.x, vp.y, vp.w, vp.h);

    const toScreen = (nx, ny) => ({ x: vp.x + nx * vp.w, y: vp.y + ny * vp.h });

    if (sec && sec.interiorExit) {
      const exitPos = toScreen(sec.interiorExit.x, sec.interiorExit.y);
      const isNearExit = nearestInteriorAction && nearestInteriorAction.type === "exit";
      ctx.save();
      ctx.strokeStyle = isNearExit ? "#22d3ee" : "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(exitPos.x, exitPos.y, 34, 17, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "700 11px Consolas, monospace";
      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(isNearExit ? "[E] SAIR P/ PÁTIO" : "PORTA • SAÍDA", exitPos.x, exitPos.y + 30);
      ctx.restore();
    }

    const hotspots = window.SimLab.Labs.getHotspots(sectorId);
    hotspots.forEach((hs, index) => {
      const hx = vp.x + hs.x * vp.w;
      const hy = vp.y + hs.y * vp.h;
      const isNear = nearestInteriorAction && nearestInteriorAction.id === hs.id;
      const color = hs.done ? "#10b981" : "#22d3ee";

      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = isNear ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.arc(hx, hy, 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = hs.done ? "rgba(6, 78, 59, 0.9)" : "rgba(11, 15, 22, 0.9)";
      ctx.beginPath();
      ctx.arc(hx, hy, 14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 12px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(hs.done ? "✓" : String(index + 1), hx, hy);

      const label = isNear ? `[E] ${hs.label}` : hs.label;
      ctx.font = "700 11px Segoe UI, sans-serif";
      const tw = ctx.measureText(label).width + 14;
      ctx.fillStyle = isNear ? "rgba(8, 145, 178, 0.94)" : "rgba(10, 14, 20, 0.88)";
      ctx.beginPath();
      ctx.roundRect(hx - tw / 2, hy + 22, tw, 20, 3);
      ctx.fill();
      ctx.fillStyle = "#f1f5f9";
      ctx.fillText(label, hx, hy + 32);
      ctx.restore();
    });

    const pPos = toScreen(state.player.x, state.player.y);
    const baseRatio = sec && sec.interiorScale ? sec.interiorScale : 0.23;
    const depthFactor = 0.72 + state.player.y * 0.48;
    window.SimLab.AvatarRenderer.drawWorldCharacter(ctx, pPos.x, pPos.y, state, timeSec, vp.h * baseRatio * depthFactor);
  }

  function drawDoorTransitionOverlay(cw, ch) {
    if (!doorTransition.active || doorTransition.alpha <= 0) return;
    ctx.save();
    ctx.fillStyle = `rgba(6, 9, 15, ${doorTransition.alpha})`;
    ctx.fillRect(0, 0, cw, ch);
    if (doorTransition.alpha > 0.45 && doorTransition.label) {
      ctx.fillStyle = `rgba(34, 211, 238, ${doorTransition.alpha})`;
      ctx.font = "700 14px Consolas, monospace";
      ctx.textAlign = "center";
      ctx.fillText(doorTransition.label, cw * 0.5, ch * 0.5);
    }
    ctx.restore();
  }

  function drawRadarMinimap() {
    if (!rctx || !radar) return;
    const state = window.SimLab.State.get();
    const rw = radar.width;
    const rh = radar.height;
    rctx.clearRect(0, 0, rw, rh);
    rctx.fillStyle = "#0a0f17";
    rctx.fillRect(0, 0, rw, rh);

    const enc = window.SimLab.DATA.encounters[state.activeEncounterIdx];
    const targetSec = enc ? window.SimLab.DATA.sectors[enc.targetSector] : null;
    const activeSecObj = state.activeSector ? window.SimLab.DATA.sectors[state.activeSector] : null;
    const px = (activeSecObj ? activeSecObj.x : state.player.x) * rw;
    const py = (activeSecObj ? activeSecObj.y : state.player.y) * rh;

    if (targetSec) {
      rctx.strokeStyle = "#22d3ee";
      rctx.lineWidth = 2.5;
      rctx.beginPath();
      rctx.moveTo(px, py);
      rctx.lineTo(targetSec.x * rw, py);
      rctx.lineTo(targetSec.x * rw, targetSec.y * rh);
      rctx.stroke();
    }

    Object.values(window.SimLab.DATA.sectors).forEach((sec) => {
      rctx.fillStyle = sec.color;
      rctx.beginPath();
      rctx.arc(sec.x * rw, sec.y * rh, 4, 0, Math.PI * 2);
      rctx.fill();
    });

    rctx.fillStyle = "#ffffff";
    rctx.beginPath();
    rctx.arc(px, py, 4, 0, Math.PI * 2);
    rctx.fill();
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
    lastTs = ts;
    const timeSec = ts / 1000;

    resizeCanvases();
    updateSimulation(dt);

    const cw = window.innerWidth;
    const ch = window.innerHeight;
    const state = window.SimLab.State.get();

    if (state.activeSector) drawInteriorSector(cw, ch, timeSec);
    else drawExteriorYard(cw, ch, timeSec);

    drawDoorTransitionOverlay(cw, ch);
    drawRadarMinimap();
    requestAnimationFrame(loop);
  }

  function init() {
    canvas = document.getElementById("simCanvas");
    ctx = canvas.getContext("2d");
    radar = document.getElementById("radarCanvas");
    rctx = radar.getContext("2d");
    setupListeners();
    requestAnimationFrame(loop);
  }

  window.SimLab.ParkEngine = {
    init,
    enterSector,
    exitSector,
    triggerPrimaryAction,
    hasActionAvailable: () => Boolean(nearestSectorId || nearestInteriorAction)
  };
})();