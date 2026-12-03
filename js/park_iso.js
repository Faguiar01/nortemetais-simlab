window.SimLab = window.SimLab || {};

(function () {
  const keys = {};
  let canvas = null;
  let ctx = null;
  let radar = null;
  let rctx = null;
  let lastTs = 0;

  let nearestSectorId = null;
  let nearestInteriorAction = null; // { type: 'hotspot' | 'exit', id, label }
  let pendingHotspotId = null;
  let pendingEnterSectorId = null;

  /* Transição cinematográfica ao atravessar portas */
  const doorTransition = {
    active: false,
    phase: "idle", // 'out' | 'in'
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
        if (typeof doorTransition.onMidpoint === "function") {
          doorTransition.onMidpoint();
        }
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

  function enterSector(sectorId) {
    const sec = window.SimLab.DATA.sectors[sectorId];
    if (!sec) return;
    startDoorTransition(`ENTRANDO // ${sec.name.toUpperCase()}`, () => {
      pendingHotspotId = null;
      pendingEnterSectorId = null;
      window.SimLab.Labs.openSector(sectorId);
      const state = window.SimLab.State.get();
      state.player.x = sec.interiorSpawn.x;
      state.player.y = sec.interiorSpawn.y;
      state.player.targetX = sec.interiorSpawn.x;
      state.player.targetY = sec.interiorSpawn.y;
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

      /* ===== CLIQUE DENTRO DE UM SETOR (INTERIOR) ===== */
      if (state.activeSector) {
        const sec = window.SimLab.DATA.sectors[state.activeSector];
        const img = window.SimLab.State.getAssetImage(state.activeSector);
        const drawerShift = rect.width > 900 ? 395 : 0;
        const vp = getCoverRect(rect.width, rect.height, img, drawerShift);

        /* Verifica clique direto em um hotspot da sala: caminha até ele e interage */
        if (window.SimLab.Labs && window.SimLab.Labs.getHotspots) {
          const hotspots = window.SimLab.Labs.getHotspots(state.activeSector);
          for (const hs of hotspots) {
            const hx = vp.x + hs.x * vp.w;
            const hy = vp.y + hs.y * vp.h;
            if (Math.hypot(cx - hx, cy - hy) <= 36) {
              const standY = Math.min(sec.walkBounds.maxY, Math.max(sec.walkBounds.minY, hs.y + 0.05));
              state.player.targetX = hs.x;
              state.player.targetY = standY;
              pendingHotspotId = hs.id;
              return;
            }
          }
        }

        /* Verifica clique na porta de saída da sala */
        if (sec && sec.interiorExit) {
          const ex = vp.x + sec.interiorExit.x * vp.w;
          const ey = vp.y + sec.interiorExit.y * vp.h;
          if (Math.hypot(cx - ex, cy - ey) <= 42) {
            exitSector();
            return;
          }
        }

        /* Caminha livremente pelo piso do interior */
        const bounds = sec ? sec.walkBounds : { minX: 0.16, maxX: 0.84, minY: 0.45, maxY: 0.85 };
        const nx = Math.max(bounds.minX, Math.min(bounds.maxX, (cx - vp.x) / vp.w));
        const ny = Math.max(bounds.minY, Math.min(bounds.maxY, (cy - vp.y) / vp.h));
        pendingHotspotId = null;
        state.player.targetX = nx;
        state.player.targetY = ny;
        return;
      }

      /* ===== CLIQUE NO PÁTIO EXTERNO ===== */
      const vp = getCoverRect(rect.width, rect.height, window.SimLab.State.getAssetImage("patio"));
      const nx = Math.max(0.08, Math.min(0.92, (cx - vp.x) / vp.w));
      const ny = Math.max(0.14, Math.min(0.90, (cy - vp.y) / vp.h));

      /* Se clicou diretamente em uma porta/marcador de setor, caminha até a porta e entra */
      let clickedSector = null;
      Object.values(window.SimLab.DATA.sectors).forEach((sec) => {
        const sx = vp.x + sec.x * vp.w;
        const sy = vp.y + sec.y * vp.h;
        if (Math.hypot(cx - sx, cy - sy) <= 42) {
          clickedSector = sec;
        }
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
    const x = (availW - w) * 0.5;
    const y = (ch - h) * 0.5;
    return { x, y, w, h };
  }

  function movePlayer(dt, bounds, speed) {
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
      p.x = Math.max(bounds.minX, Math.min(bounds.maxX, p.x + vx * speed * dt));
      p.y = Math.max(bounds.minY, Math.min(bounds.maxY, p.y + vy * speed * dt));
      p.targetX = p.x;
      p.targetY = p.y;
      p.angle = Math.atan2(vy, vx);
      p.walkCycle += dt * 11;
    } else {
      const dx = p.targetX - p.x;
      const dy = p.targetY - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.005) {
        const step = Math.min(dist, speed * dt);
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
        p.angle = Math.atan2(dy, dx);
        p.walkCycle += dt * 11;
      } else {
        p.walkCycle = 0;
      }
    }
  }

  function updateSimulation(dt) {
    updateTransition(dt);
    if (doorTransition.active) return;

    const state = window.SimLab.State.get();
    const p = state.player;

    /* ===== SIMULAÇÃO DENTRO DE UM SETOR ===== */
    if (state.activeSector) {
      nearestSectorId = null;
      const sec = window.SimLab.DATA.sectors[state.activeSector];
      const bounds = sec ? sec.walkBounds : { minX: 0.16, maxX: 0.84, minY: 0.45, maxY: 0.85 };
      movePlayer(dt, bounds, 0.25);

      /* Dispara hotspot se clicou nele e já chegou perto */
      if (pendingHotspotId) {
        const hsList = window.SimLab.Labs.getHotspots(state.activeSector);
        const targetHs = hsList.find((h) => h.id === pendingHotspotId);
        if (targetHs && Math.hypot(p.x - targetHs.x, p.y - targetHs.y) < 0.095) {
          const idToRun = pendingHotspotId;
          pendingHotspotId = null;
          window.SimLab.Labs.triggerHotspot(state.activeSector, idToRun);
        }
      }

      /* Verifica proximidade com pontos da sala ou com a porta de saída */
      let foundAction = null;
      if (sec && sec.interiorExit) {
        const dExit = Math.hypot(p.x - sec.interiorExit.x, p.y - sec.interiorExit.y);
        if (dExit < 0.09) {
          foundAction = { type: "exit", id: "exit", label: "Sair pela porta para o Pátio" };
        }
      }

      if (!foundAction && window.SimLab.Labs && window.SimLab.Labs.getHotspots) {
        const hotspots = window.SimLab.Labs.getHotspots(state.activeSector);
        let minD = 0.095;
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

    /* ===== SIMULAÇÃO NO PÁTIO EXTERNO ===== */
    nearestInteriorAction = null;
    movePlayer(dt, { minX: 0.08, maxX: 0.92, minY: 0.14, maxY: 0.90 }, 0.22);

    if (pendingEnterSectorId) {
      const targetSec = window.SimLab.DATA.sectors[pendingEnterSectorId];
      if (targetSec && Math.hypot(p.x - targetSec.x, p.y - targetSec.y) < 0.055) {
        const id = pendingEnterSectorId;
        pendingEnterSectorId = null;
        enterSector(id);
        return;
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
        if (nearestInteriorAction.type === "exit") {
          exitSector();
        } else if (nearestInteriorAction.type === "hotspot") {
          window.SimLab.Labs.triggerHotspot(state.activeSector, nearestInteriorAction.id);
        }
      }
      return;
    }

    if (nearestSectorId) {
      enterSector(nearestSectorId);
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

    /* Rota GPS no piso até a porta do encontro ativo */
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

    /* Portais de Entrada dos 4 Setores */
    Object.values(window.SimLab.DATA.sectors).forEach((sec) => {
      const pos = toScreen(sec.x, sec.y);
      const isTarget = targetSec && targetSec.id === sec.id;
      const isNear = nearestSectorId === sec.id;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4);
      const rx = (isTarget ? 30 : 23) + pulse * 4;
      const ry = rx * 0.52;

      const beamGrad = ctx.createLinearGradient(pos.x, pos.y - 62, pos.x, pos.y);
      beamGrad.addColorStop(0, "rgba(34, 211, 238, 0)");
      beamGrad.addColorStop(1, isTarget ? "rgba(34, 211, 238, 0.28)" : "rgba(245, 158, 11, 0.16)");
      ctx.fillStyle = beamGrad;
      ctx.fillRect(pos.x - rx * 0.65, pos.y - 62, rx * 1.3, 62);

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

    drawDestinationMarker(toScreen(state.player.targetX, state.player.targetY), state.player);
    drawOperator(pPos.x, pPos.y, state, timeSec, 1.0);
  }

  function drawDestinationMarker(destPos, player) {
    const dDest = Math.hypot(player.targetX - player.x, player.targetY - player.y);
    if (dDest <= 0.015) return;
    ctx.save();
    ctx.strokeStyle = "rgba(34, 211, 238, 0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(destPos.x, destPos.y, 13, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function shadeHex(hex, amount) {
    const clean = (hex || "#1e3a5f").replace("#", "");
    const num = parseInt(clean, 16);
    if (Number.isNaN(num)) return hex;
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (num & 255) + amount));
    return `rgb(${r}, ${g}, ${b})`;
  }

  /* Avatar 2.5D Articulado com Proporções Realistas e Customização */
  function drawOperator(x, y, state, timeSec, scale) {
    const s = scale || 1.0;
    const walking = state.player.walkCycle > 0;
    const stride = walking ? Math.sin(state.player.walkCycle) : 0;
    const bob = walking ? Math.abs(Math.cos(state.player.walkCycle)) * 2.2 : 0;
    const facingLeft = Math.cos(state.player.angle) < -0.15;
    const dir = facingLeft ? -1 : 1;

    const uniform = state.uniformColor || "#1e3a5f";
    const uniformDark = shadeHex(uniform, -26);
    const uniformLight = shadeHex(uniform, 22);
    const skin = state.skinTone || "#d8a47f";
    const skinDark = shadeHex(skin, -24);

    const epiCount = window.SimLab.State.getEpiCount();
    const showVest =
      state.vestStyle === "yellow" ||
      state.vestStyle === "orange" ||
      (state.vestStyle === "auto" && epiCount >= 3);
    const vestColor = state.vestStyle === "orange" ? "#ea580c" : "#84cc16";

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    /* Sombra realista de contato no piso */
    const shadowGrad = ctx.createRadialGradient(0, 2, 2, 0, 2, 18);
    shadowGrad.addColorStop(0, "rgba(0, 0, 0, 0.58)");
    shadowGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bob);

    /* ===== PERNAS & BOTINAS NR-6 ARTICULADAS ===== */
    const drawLeg = (hipX, swing, isBack) => {
      const footX = hipX + swing * 6.5 * dir;
      const footY = -Math.max(0, -swing * 3.0);
      const kneeX = (hipX + footX) * 0.5 + 2.2 * dir;
      const kneeY = -11 + footY * 0.4;

      ctx.strokeStyle = isBack ? uniformDark : uniform;
      ctx.lineWidth = 5.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hipX, -20);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY - 3);
      ctx.stroke();

      /* Botina de segurança */
      ctx.fillStyle = state.equippedEpis.botina ? "#111827" : "#334155";
      ctx.beginPath();
      ctx.roundRect(footX - 3.5, footY - 4.5, 8.5, 5, 2);
      ctx.fill();

      if (state.equippedEpis.botina) {
        /* Biqueira reforçada e detalhe refletivo */
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(footX + (dir > 0 ? 2.5 : -3.5), footY - 3.5, 2.5, 3);
      }
    };

    drawLeg(-3.2 * dir, -stride, true);
    drawLeg(3.2 * dir, stride, false);

    /* ===== BRAÇO DE TRÁS ===== */
    const drawArm = (shoulderX, swing, isBack) => {
      const handX = shoulderX - swing * 6.5 * dir;
      const handY = -20 - Math.abs(swing) * 1.5;
      const elbowX = (shoulderX + handX) * 0.5 - 1.8 * dir;
      const elbowY = -28;

      ctx.strokeStyle = isBack ? uniformDark : uniformLight;
      ctx.lineWidth = 4.4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(shoulderX, -36);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      /* Mão / Luva NR-6 */
      ctx.fillStyle = state.equippedEpis.luvas ? "#f59e0b" : skin;
      ctx.beginPath();
      ctx.arc(handX, handY, 2.8, 0, Math.PI * 2);
      ctx.fill();
    };

    drawArm(-7.5 * dir, stride, true);

    /* ===== TRONCO & JALECO INDUSTRIAL ===== */
    const torsoGrad = ctx.createLinearGradient(-10, -39, 10, -19);
    torsoGrad.addColorStop(0, uniformLight);
    torsoGrad.addColorStop(1, uniformDark);
    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = "#090d14";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-8.5, -39, 17, 20, [5, 5, 3, 3]);
    ctx.fill();
    ctx.stroke();

    /* Colete de alta visibilidade com faixas prata */
    if (showVest) {
      ctx.fillStyle = vestColor;
      ctx.beginPath();
      ctx.roundRect(-8.2, -38.5, 16.4, 18.5, [4, 4, 2, 2]);
      ctx.fill();

      /* Abertura frontal do jaleco */
      ctx.fillStyle = uniformDark;
      ctx.fillRect(-1.2, -38.5, 2.4, 18.5);

      /* Faixas refletivas */
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(-8, -31, 16, 2.2);
      ctx.fillRect(-8, -25, 16, 2.2);
    }

    /* Crachá funcional no peito */
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(2.5 * dir - 1.5, -34, 3.2, 4.2);
    ctx.fillStyle = "#0284c7";
    ctx.fillRect(2.5 * dir - 1.5, -34, 3.2, 1.3);

    /* Cinto industrial */
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(-8.2, -21, 16.4, 2.4);

    /* ===== PESCOÇO E CABEÇA ===== */
    ctx.fillStyle = skinDark;
    ctx.fillRect(-2.4, -42, 4.8, 4);

    const headGrad = ctx.createRadialGradient(-2 * dir, -49, 1, 0, -47, 8);
    headGrad.addColorStop(0, skin);
    headGrad.addColorStop(1, skinDark);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(0, -47.5, 6.8, 0, Math.PI * 2);
    ctx.fill();

    /* Cabelo (quando sem capacete ou aparecendo na nuca) */
    const hairStyle = state.hairStyle || "short";
    ctx.fillStyle = "#1c1917";
    if (!state.equippedEpis.capacete) {
      if (hairStyle === "bun") {
        ctx.beginPath();
        ctx.arc(-6.8 * dir, -50, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(0, -48.5, 7.0, Math.PI * 0.95, Math.PI * 2.05);
      ctx.fill();
    } else if (hairStyle === "bun") {
      ctx.beginPath();
      ctx.arc(-7.2 * dir, -48, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Olho / Expressão discreta voltada para a direção do passo */
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(3.4 * dir, -47.5, 1.1, 0, Math.PI * 2);
    ctx.fill();

    /* Óculos de Segurança Ampla Visão (NR-6) */
    if (state.equippedEpis.oculos) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.roundRect(dir > 0 ? -1.5 : -6.5, -49.6, 8.2, 3.4, 1.2);
      ctx.fill();
      ctx.stroke();

      /* Brilho na lente */
      ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
      ctx.fillRect(dir > 0 ? 0.5 : -4.5, -49.0, 3.2, 1.0);
    }

    /* Abafador Auricular (NR-6 / NR-15) */
    if (state.equippedEpis.auricular) {
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, -48, 7.6, Math.PI, 0);
      ctx.stroke();

      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-2.8, -50.2, 5.2, 6.2, 2);
      ctx.fill();
      ctx.stroke();
    }

    /* Capacete de Segurança 3D com Aba Frontal (NR-6) */
    if (state.equippedEpis.capacete) {
      const helmet = state.helmetColor || "#f8fafc";
      const helmetDark = shadeHex(helmet, -32);
      const hGrad = ctx.createLinearGradient(-7, -56, 7, -49);
      hGrad.addColorStop(0, helmet);
      hGrad.addColorStop(1, helmetDark);

      ctx.fillStyle = hGrad;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, -50.5, 7.6, Math.PI, 0);
      /* Aba frontal direcionada */
      ctx.lineTo(dir > 0 ? 10.5 : 7.8, -49.8);
      ctx.lineTo(dir > 0 ? -7.8 : -10.5, -49.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Nervura superior do capacete */
      ctx.strokeStyle = "rgba(255,255,255,0.45)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-2, -57.5);
      ctx.lineTo(2, -57.5);
      ctx.stroke();
    }

    /* ===== BRAÇO DA FRENTE ===== */
    drawArm(7.5 * dir, -stride, false);

    /* Indicador tático discreto acima do jogador */
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.65 + pulse * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(0, -61);
    ctx.lineTo(-4, -66);
    ctx.lineTo(4, -66);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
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

    if (img) {
      ctx.drawImage(img, vp.x, vp.y, vp.w, vp.h);
      ctx.fillStyle = "rgba(5, 8, 13, 0.14)";
      ctx.fillRect(0, 0, cw, ch);
    } else {
      drawYardFallback(cw, ch);
    }

    const toScreen = (nx, ny) => ({
      x: vp.x + nx * vp.w,
      y: vp.y + ny * vp.h
    });

    /* Portal da Porta de Saída de volta ao Pátio */
    if (sec && sec.interiorExit) {
      const exitPos = toScreen(sec.interiorExit.x, sec.interiorExit.y);
      const isNearExit = nearestInteriorAction && nearestInteriorAction.type === "exit";
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4);

      ctx.save();
      ctx.strokeStyle = isNearExit ? "#22d3ee" : "#f59e0b";
      ctx.lineWidth = isNearExit ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.ellipse(exitPos.x, exitPos.y, 32 + pulse * 4, 16 + pulse * 2, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
      ctx.beginPath();
      ctx.ellipse(exitPos.x, exitPos.y, 24, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      const exitLabel = isNearExit ? "[E] SAIR P/ PÁTIO" : "PORTA • SAÍDA";
      ctx.font = "700 11px Consolas, monospace";
      const ew = ctx.measureText(exitLabel).width + 14;
      ctx.fillStyle = isNearExit ? "rgba(8, 145, 178, 0.95)" : "rgba(11, 15, 22, 0.9)";
      ctx.strokeStyle = isNearExit ? "#22d3ee" : "#f59e0b";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(exitPos.x - ew / 2, exitPos.y + 18, ew, 20, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.textAlign = "center";
      ctx.fillText(exitLabel, exitPos.x, exitPos.y + 32);
      ctx.restore();
    }

    /* Pontos Interativos (Hotspots) no interior */
    if (window.SimLab.Labs && window.SimLab.Labs.getHotspots) {
      const hotspots = window.SimLab.Labs.getHotspots(sectorId);
      hotspots.forEach((hs, index) => {
        const hx = vp.x + hs.x * vp.w;
        const hy = vp.y + hs.y * vp.h;
        const isNear = nearestInteriorAction && nearestInteriorAction.id === hs.id;
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5 + index);
        const color = hs.done ? "#10b981" : "#22d3ee";

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = isNear ? 3.5 : 2.5;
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

        const label = isNear ? `[E] ${hs.label}` : hs.label;
        ctx.font = "700 11px Segoe UI, sans-serif";
        const tw = ctx.measureText(label).width + 14;
        ctx.fillStyle = isNear ? "rgba(8, 145, 178, 0.94)" : "rgba(10, 14, 20, 0.88)";
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(hx - tw / 2, hy + 22, tw, 20, 3);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#f1f5f9";
        ctx.fillText(label, hx, hy + 32);
        ctx.restore();
      });
    }

    /* Destino do clique + Avatar 2.5D caminhando dentro da sala */
    const pPos = toScreen(state.player.x, state.player.y);
    drawDestinationMarker(toScreen(state.player.targetX, state.player.targetY), state.player);
    drawOperator(pPos.x, pPos.y, state, timeSec, 1.48);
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
    const activeSecObj = state.activeSector ? window.SimLab.DATA.sectors[state.activeSector] : null;
    const px = (activeSecObj ? activeSecObj.x : state.player.x) * rw;
    const py = (activeSecObj ? activeSecObj.y : state.player.y) * rh;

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
    getCoverRect,
    enterSector,
    exitSector,
    triggerPrimaryAction,
    hasActionAvailable: () => Boolean(nearestSectorId || nearestInteriorAction),
    getNearestSector: () => nearestSectorId
  };
})();