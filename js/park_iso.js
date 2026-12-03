window.SimLab = window.SimLab || {};

(function () {
  const keys = {};
  let canvas = null;
  let ctx = null;
  let radar = null;
  let rctx = null;
  let lastTs = 0;
  let nearestSectorId = null;

  function setupListeners() {
    window.addEventListener("keydown", (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
      keys[e.key.toLowerCase()] = true;
    });

    window.addEventListener("keyup", (e) => {
      keys[e.key.toLowerCase()] = false;
    });

    canvas.addEventListener("click", (e) => {
      const state = window.SimLab.State.get();
      const rect = canvas.getBoundingClientRect();
      const cx = e.clientX - rect.left;
      const cy = e.clientY - rect.top;

      if (state.activeSector) {
        if (window.SimLab.Labs && window.SimLab.Labs.handleCanvasClick) {
          window.SimLab.Labs.handleCanvasClick(state.activeSector, cx, cy, rect.width, rect.height);
        }
        return;
      }

      const vp = getCoverRect(rect.width, rect.height, window.SimLab.State.getAssetImage("patio"));
      const nx = Math.max(0.08, Math.min(0.92, (cx - vp.x) / vp.w));
      const ny = Math.max(0.14, Math.min(0.90, (cy - vp.y) / vp.h));
      state.player.targetX = nx;
      state.player.targetY = ny;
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
    const x = (availW - w) * 0.5;
    const y = (ch - h) * 0.5;
    return { x, y, w, h };
  }

  function updateSimulation(dt) {
    const state = window.SimLab.State.get();
    if (state.activeSector) {
      updatePromptUI(null);
      return;
    }

    const p = state.player;
    const speed = 0.22;
    let vx = 0;
    let vy = 0;

    if (keys["w"] || keys["arrowup"]) vy -= 1;
    if (keys["s"] || keys["arrowdown"]) vy += 1;
    if (keys["a"] || keys["arrowleft"]) vx -= 1;
    if (keys["d"] || keys["arrowright"]) vx += 1;

    if (vx !== 0 || vy !== 0) {
      const len = Math.hypot(vx, vy);
      vx /= len;
      vy /= len;
      p.x = Math.max(0.08, Math.min(0.92, p.x + vx * speed * dt));
      p.y = Math.max(0.14, Math.min(0.90, p.y + vy * speed * dt));
      p.targetX = p.x;
      p.targetY = p.y;
      p.angle = Math.atan2(vy, vx);
      p.walkCycle += dt * 10;
    } else {
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.005) {
        const step = Math.min(dist, speed * dt);
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
        p.angle = Math.atan2(dy, dx);
        p.walkCycle += dt * 10;
      } else {
        p.walkCycle = 0;
      }
    }

    const sectors = window.SimLab.DATA.sectors;
    let found = null;
    let minDist = 0.085;
    Object.values(sectors).forEach((sec) => {
      const d = Math.hypot(p.x - sec.x, p.y - sec.y);
      if (d < minDist) {
        minDist = d;
        found = sec;
      }
    });

    nearestSectorId = found ? found.id : null;
    updatePromptUI(found);
  }

  function updatePromptUI(sectorObj) {
    const promptEl = document.getElementById("actionPrompt");
    const textEl = document.getElementById("actionPromptText");
    if (!promptEl || !textEl) return;

    if (sectorObj) {
      promptEl.classList.remove("hidden");
      textEl.textContent = sectorObj.prompt;
    } else {
      promptEl.classList.add("hidden");
    }
  }

  function drawYardFallback(cw, ch) {
    ctx.fillStyle = "#161b22";
    ctx.fillRect(0, 0, cw, ch);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
    ctx.lineWidth = 1;
    for (let x = 0; x < cw; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ch);
      ctx.stroke();
    }
    for (let y = 0; y < ch; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cw, y);
      ctx.stroke();
    }
  }

  function drawExteriorYard(cw, ch, timeSec) {
    const state = window.SimLab.State.get();
    const img = window.SimLab.State.getAssetImage("patio");
    const vp = getCoverRect(cw, ch, img);

    if (img) {
      ctx.drawImage(img, vp.x, vp.y, vp.w, vp.h);
      const grad = ctx.createRadialGradient(cw * 0.5, ch * 0.5, ch * 0.25, cw * 0.5, ch * 0.5, cw * 0.72);
      grad.addColorStop(0, "rgba(0,0,0,0.02)");
      grad.addColorStop(1, "rgba(5,8,13,0.38)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cw, ch);
    } else {
      drawYardFallback(cw, ch);
    }

    const toScreen = (nx, ny) => ({
      x: vp.x + nx * vp.w,
      y: vp.y + ny * vp.h
    });

    /* Rota GPS tática no piso até o objetivo do encontro ativo */
    const enc = window.SimLab.DATA.encounters[state.activeEncounterIdx];
    const targetSec = enc ? window.SimLab.DATA.sectors[enc.targetSector] : null;
    const pPos = toScreen(state.player.x, state.player.y);

    if (targetSec) {
      const tPos = toScreen(targetSec.x, targetSec.y);
      ctx.save();
      ctx.strokeStyle = "rgba(34, 211, 238, 0.65)";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -timeSec * 36;
      ctx.beginPath();
      ctx.moveTo(pPos.x, pPos.y);
      ctx.lineTo(tPos.x, tPos.y);
      ctx.stroke();
      ctx.restore();
    }

    /* Marcadores Luminosos (Coronas GTA) nos 4 Setores */
    Object.values(window.SimLab.DATA.sectors).forEach((sec) => {
      const pos = toScreen(sec.x, sec.y);
      const isTarget = targetSec && targetSec.id === sec.id;
      const isNear = nearestSectorId === sec.id;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4);
      const rx = (isTarget ? 32 : 24) + pulse * 4;
      const ry = rx * 0.52;

      const beamGrad = ctx.createLinearGradient(pos.x, pos.y - 68, pos.x, pos.y);
      beamGrad.addColorStop(0, "rgba(34, 211, 238, 0)");
      beamGrad.addColorStop(1, isTarget ? "rgba(34, 211, 238, 0.28)" : "rgba(245, 158, 11, 0.16)");
      ctx.fillStyle = beamGrad;
      ctx.fillRect(pos.x - rx * 0.65, pos.y - 68, rx * 1.3, 68);

      ctx.save();
      ctx.strokeStyle = isTarget ? "#22d3ee" : sec.color;
      ctx.lineWidth = isNear ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = isTarget ? "rgba(34, 211, 238, 0.24)" : "rgba(15, 23, 42, 0.45)";
      ctx.beginPath();
      ctx.ellipse(pos.x, pos.y, rx * 0.65, ry * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();

      const label = isNear ? `[E] ${sec.name}` : sec.name;
      ctx.font = "700 11px Segoe UI, sans-serif";
      const tw = ctx.measureText(label).width + 16;
      const bx = pos.x - tw / 2;
      const by = pos.y - 42;

      ctx.fillStyle = isNear ? "rgba(8, 145, 178, 0.94)" : "rgba(11, 15, 22, 0.88)";
      ctx.strokeStyle = isTarget ? "#22d3ee" : "rgba(148, 163, 184, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(bx, by, tw, 22, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(label, pos.x, by + 15);
      ctx.restore();
    });

    /* Destino do clique no piso */
    const dDest = Math.hypot(state.player.targetX - state.player.x, state.player.targetY - state.player.y);
    if (dDest > 0.015) {
      const destPos = toScreen(state.player.targetX, state.player.targetY);
      ctx.strokeStyle = "rgba(34, 211, 238, 0.75)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(destPos.x, destPos.y, 12, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    /* Operador Adulto 2.5D */
    drawOperator(pPos.x, pPos.y, state, timeSec);
  }

  function drawOperator(x, y, state, timeSec) {
    const walkOffset = state.player.walkCycle > 0 ? Math.sin(state.player.walkCycle) * 3.5 : 0;
    const epiCount = window.SimLab.State.getEpiCount();

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
    ctx.beginPath();
    ctx.ellipse(0, 2, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = state.equippedEpis.botina ? "#0f172a" : "#334155";
    ctx.fillRect(-6, -6 + walkOffset, 5, 8);
    ctx.fillRect(1, -6 - walkOffset, 5, 8);

    ctx.fillStyle = state.uniformColor || "#1e3a5f";
    ctx.strokeStyle = "#090d14";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-9, -22, 18, 17, 4);
    ctx.fill();
    ctx.stroke();

    if (epiCount >= 3) {
      ctx.fillStyle = "#a3e635";
      ctx.fillRect(-8, -18, 16, 2.5);
      ctx.fillRect(-8, -12, 16, 2.5);
    }

    ctx.fillStyle = state.equippedEpis.luvas ? "#f59e0b" : "#d6a584";
    ctx.beginPath();
    ctx.arc(-10, -11 - walkOffset * 0.6, 3, 0, Math.PI * 2);
    ctx.arc(10, -11 + walkOffset * 0.6, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#d6a584";
    ctx.beginPath();
    ctx.arc(0, -28, 6.5, 0, Math.PI * 2);
    ctx.fill();

    if (state.equippedEpis.oculos) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-5, -30, 10, 2.5);
    }

    if (state.equippedEpis.auricular) {
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(-8, -31, 2.5, 6);
      ctx.fillRect(5.5, -31, 2.5, 6);
    }

    if (state.equippedEpis.capacete) {
      ctx.fillStyle = state.helmetColor || "#f8fafc";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, -30, 7.5, Math.PI, 0);
      ctx.lineTo(8.5, -29);
      ctx.lineTo(-8.5, -29);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.65 + pulse * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(0, -41);
    ctx.lineTo(-4, -46);
    ctx.lineTo(4, -46);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawInteriorSector(cw, ch, timeSec) {
    const state = window.SimLab.State.get();
    const sectorId = state.activeSector;
    const img = window.SimLab.State.getAssetImage(sectorId);
    const drawerShift = cw > 900 ? 395 : 0;
    const vp = getCoverRect(cw, ch, img, drawerShift);

    ctx.fillStyle = "#090d14";
    ctx.fillRect(0, 0, cw, ch);

    if (img) {
      ctx.drawImage(img, vp.x, vp.y, vp.w, vp.h);
      ctx.fillStyle = "rgba(5, 8, 13, 0.18)";
      ctx.fillRect(0, 0, cw, ch);
    } else {
      drawYardFallback(cw, ch);
    }

    if (window.SimLab.Labs && window.SimLab.Labs.getHotspots) {
      const hotspots = window.SimLab.Labs.getHotspots(sectorId);
      hotspots.forEach((hs, index) => {
        const hx = vp.x + hs.x * vp.w;
        const hy = vp.y + hs.y * vp.h;
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5 + index);
        const color = hs.done ? "#10b981" : "#22d3ee";

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(hx, hy, 18 + pulse * 5, 0, Math.PI * 2);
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

        ctx.font = "700 11px Segoe UI, sans-serif";
        const tw = ctx.measureText(hs.label).width + 14;
        ctx.fillStyle = "rgba(10, 14, 20, 0.88)";
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(hx - tw / 2, hy + 22, tw, 20, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f1f5f9";
        ctx.fillText(hs.label, hx, hy + 32);
        ctx.restore();
      });
    }
  }

  function drawRadarMinimap() {
    if (!rctx || !radar) return;
    const state = window.SimLab.State.get();
    const rw = radar.width;
    const rh = radar.height;

    rctx.clearRect(0, 0, rw, rh);
    rctx.fillStyle = "#0a0f17";
    rctx.fillRect(0, 0, rw, rh);

    rctx.fillStyle = "#1e293b";
    rctx.fillRect(rw * 0.14, rh * 0.56, rw * 0.18, rh * 0.24);
    rctx.fillRect(rw * 0.14, rh * 0.22, rw * 0.20, rh * 0.24);
    rctx.fillRect(rw * 0.40, rh * 0.18, rw * 0.22, rh * 0.24);
    rctx.fillRect(rw * 0.68, rh * 0.28, rw * 0.22, rh * 0.26);

    rctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    rctx.lineWidth = 6;
    rctx.strokeRect(rw * 0.25, rh * 0.36, rw * 0.52, rh * 0.32);

    const enc = window.SimLab.DATA.encounters[state.activeEncounterIdx];
    const targetSec = enc ? window.SimLab.DATA.sectors[enc.targetSector] : null;
    const px = state.player.x * rw;
    const py = state.player.y * rh;

    if (targetSec) {
      const tx = targetSec.x * rw;
      const ty = targetSec.y * rh;
      rctx.strokeStyle = "#22d3ee";
      rctx.lineWidth = 2.5;
      rctx.beginPath();
      rctx.moveTo(px, py);
      rctx.lineTo(tx, py);
      rctx.lineTo(tx, ty);
      rctx.stroke();
    }

    Object.values(window.SimLab.DATA.sectors).forEach((sec) => {
      const sx = sec.x * rw;
      const sy = sec.y * rh;
      rctx.fillStyle = sec.color;
      rctx.beginPath();
      rctx.arc(sx, sy, 4, 0, Math.PI * 2);
      rctx.fill();
    });

    rctx.save();
    rctx.translate(px, py);
    rctx.rotate(state.player.angle);
    rctx.fillStyle = "#ffffff";
    rctx.beginPath();
    rctx.moveTo(6, 0);
    rctx.lineTo(-4, -4);
    rctx.lineTo(-2, 0);
    rctx.lineTo(-4, 4);
    rctx.closePath();
    rctx.fill();
    rctx.restore();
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

    if (state.activeSector) {
      drawInteriorSector(cw, ch, timeSec);
    } else {
      drawExteriorYard(cw, ch, timeSec);
    }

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
    getCoverRect,
    getNearestSector: () => nearestSectorId
  };
})();