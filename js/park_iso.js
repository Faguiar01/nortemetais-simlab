/* ==========================================================================
   NorteMetais SimLab 4.0 — Motor do Parque Industrial Isométrico 2.5D
   ========================================================================== */

window.SimLab = window.SimLab || {};

window.SimLab.ParkIso = (function () {
  var canvas = null;
  var ctx = null;
  var hooks = {};
  var rafId = null;

  /* Parâmetros de projeção isométrica (auto-ajustados ao tamanho do canvas) */
  var GRID_W = 12;
  var GRID_H = 10;
  var tileW = 76;
  var tileH = 38;
  var originX = 0;
  var originY = 0;
  var dpr = 1;

  /* Estado de interação e animação */
  var hoveredBuilding = null;
  var targetPos = null;
  var pendingBuildingId = null;
  var keysPressed = {};
  var animTime = 0;
  var walkPhase = 0;
  var lastFrame = 0;

  function init(canvasEl, callbacks) {
    canvas = canvasEl;
    if (!canvas) return;
    ctx = canvas.getContext("2d");
    hooks = callbacks || {};

    bindEvents();
    resize();
    lastFrame = performance.now();
    if (rafId) cancelAnimationFrame(rafId);
    loop(lastFrame);
  }

  function resize() {
    if (!canvas) return;
    var rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : canvas.getBoundingClientRect();
    var w = Math.max(320, Math.floor(rect.width || window.innerWidth));
    var h = Math.max(360, Math.floor(rect.height || (window.innerHeight - 130)));

    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";

    /* Calcula escala isométrica para caber todo o parque confortavelmente */
    var scaleByW = (w * 0.88) / ((GRID_W + GRID_H) * 0.5);
    var scaleByH = (h * 0.78) / ((GRID_W + GRID_H) * 0.25);
    tileW = Math.max(42, Math.min(92, Math.min(scaleByW, scaleByH)));
    tileH = tileW * 0.5;

    originX = w * 0.5 + ((GRID_H - GRID_W) * tileW) * 0.22;
    originY = (h - ((GRID_W + GRID_H) * tileH * 0.5)) * 0.5 + 18;
  }

  function isoToScreen(gx, gy, gz) {
    var z = gz || 0;
    return {
      x: originX + (gx - gy) * (tileW * 0.5),
      y: originY + (gx + gy) * (tileH * 0.5) - z * (tileH * 0.85)
    };
  }

  function screenToIso(sx, sy) {
    var dx = sx - originX;
    var dy = sy - originY;
    var gx = (dx / (tileW * 0.5) + dy / (tileH * 0.5)) * 0.5;
    var gy = (dy / (tileH * 0.5) - dx / (tileW * 0.5)) * 0.5;
    return { x: gx, y: gy };
  }

  function getMaxUnlockedEncounter() {
    var st = window.SimLab.State.get();
    var arr = st.unlockedEncounters || [1];
    return Math.max.apply(null, arr);
  }

  function isBuildingAccessible(b) {
    return b.available && getMaxUnlockedEncounter() >= b.minEncounter;
  }

  function getBuildingAlertStatus(b) {
    var st = window.SimLab.State.get();
    var p = st.progress;
    var enc = st.currentEncounter;

    if (!b.available) return "future";
    if (!isBuildingAccessible(b)) return "locked";

    if (b.id === "portaria") {
      if (!p.epiReady) return "alert";
      if (enc >= 2 && !p.wasteCompleted) return "alert";
      return "ok";
    }
    if (b.id === "galpao") {
      if (!p.diagCompleted) return "alert";
      if (enc >= 2 && !p.nr12Fixed) return "alert";
      if (enc >= 3 && (!p.fiveSCompleted || !p.ergoFixed)) return "alert";
      return "ok";
    }
    if (b.id === "almoxarifado") {
      if (enc >= 3 && !p.layoutFixed) return "alert";
      return p.layoutFixed ? "ok" : "idle";
    }
    if (b.id === "kaizen") {
      if (enc >= 4 && (!p.paretoSolved || !p.kaizenSolved)) return "alert";
      return p.kaizenSolved ? "ok" : "idle";
    }
    return "idle";
  }

  function getBuildingDoorPos(b) {
    return {
      x: b.gx + b.w * 0.5,
      y: b.gy + b.d + 0.55
    };
  }

  function hitTestBuilding(sx, sy) {
    var buildings = window.SimLab.DATA.buildings.slice().sort(function (a, b) {
      return (b.gx + b.gy + b.w + b.d) - (a.gx + a.gy + a.w + a.d);
    });

    for (var i = 0; i < buildings.length; i++) {
      var b = buildings[i];
      var topPt = isoToScreen(b.gx, b.gy, b.h);
      var rightPt = isoToScreen(b.gx + b.w, b.gy, b.h);
      var frontTop = isoToScreen(b.gx + b.w, b.gy + b.d, b.h);
      var leftPt = isoToScreen(b.gx, b.gy + b.d, b.h);
      var baseRight = isoToScreen(b.gx + b.w, b.gy, 0);
      var baseFront = isoToScreen(b.gx + b.w, b.gy + b.d, 0);
      var baseLeft = isoToScreen(b.gx, b.gy + b.d, 0);

      var poly = [topPt, rightPt, baseRight, baseFront, baseLeft, leftPt];
      if (pointInPolygon(sx, sy, poly)) {
        return b;
      }
      /* Também checa sobre a plaquinha flutuante do teto */
      var labelPt = isoToScreen(b.gx + b.w * 0.5, b.gy + b.d * 0.5, b.h + 0.8);
      if (Math.abs(sx - labelPt.x) < 62 && Math.abs(sy - labelPt.y) < 16) {
        return b;
      }
    }
    return null;
  }

  function pointInPolygon(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i].x, yi = poly[i].y;
      var xj = poly[j].x, yj = poly[j].y;
      var intersect = ((yi > y) !== (yj > y)) &&
        (x < (xj - xi) * (y - yi) / ((yj - yi) || 0.0001) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function getPointerPos(ev) {
    var rect = canvas.getBoundingClientRect();
    var clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
    var clientY = ev.touches ? ev.touches[0].clientY : ev.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  function walkToBuilding(buildingId, autoOpen) {
    var b = window.SimLab.DATA.buildings.find(function (item) { return item.id === buildingId; });
    if (!b) return;
    targetPos = getBuildingDoorPos(b);
    pendingBuildingId = autoOpen ? b.id : null;
  }

  function bindEvents() {
    window.addEventListener("resize", resize);

    canvas.addEventListener("mousemove", function (ev) {
      var pt = getPointerPos(ev);
      var hit = hitTestBuilding(pt.x, pt.y);
      hoveredBuilding = hit;
      canvas.style.cursor = hit ? "pointer" : "default";
    });

    canvas.addEventListener("mouseleave", function () {
      hoveredBuilding = null;
      canvas.style.cursor = "default";
    });

    canvas.addEventListener("click", function (ev) {
      var pt = getPointerPos(ev);
      var hit = hitTestBuilding(pt.x, pt.y);
      if (hit) {
        walkToBuilding(hit.id, true);
        return;
      }
      var iso = screenToIso(pt.x, pt.y);
      if (iso.x >= 0.4 && iso.x <= GRID_W - 0.4 && iso.y >= 0.4 && iso.y <= GRID_H - 0.4) {
        targetPos = { x: iso.x, y: iso.y };
        pendingBuildingId = null;
      }
    });

    window.addEventListener("keydown", function (ev) {
      var tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (hooks.isModalOpen && hooks.isModalOpen()) return;

      var k = ev.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].indexOf(k) !== -1) {
        keysPressed[k] = true;
        targetPos = null;
        pendingBuildingId = null;
      }
      if (k === "enter" || k === " ") {
        var near = findNearestBuilding();
        if (near && hooks.onEnterBuilding) {
          ev.preventDefault();
          hooks.onEnterBuilding(near);
        }
      }
    });

    window.addEventListener("keyup", function (ev) {
      keysPressed[ev.key.toLowerCase()] = false;
    });
  }

  function findNearestBuilding() {
    var pos = window.SimLab.State.get().playerPos;
    var best = null;
    var bestDist = 2.0;
    window.SimLab.DATA.buildings.forEach(function (b) {
      var door = getBuildingDoorPos(b);
      var d = Math.hypot(pos.x - door.x, pos.y - door.y);
      if (d < bestDist) {
        bestDist = d;
        best = b;
      }
    });
    return best;
  }

  function updateMovement(dt) {
    var st = window.SimLab.State.get();
    var pos = st.playerPos;
    var speed = 3.6;
    var moved = false;

    /* Controle via Teclado (direção isométrica intuitiva) */
    var vx = 0;
    var vy = 0;
    if (keysPressed["w"] || keysPressed["arrowup"]) { vx -= 1; vy -= 1; }
    if (keysPressed["s"] || keysPressed["arrowdown"]) { vx += 1; vy += 1; }
    if (keysPressed["a"] || keysPressed["arrowleft"]) { vx -= 1; vy += 1; }
    if (keysPressed["d"] || keysPressed["arrowright"]) { vx += 1; vy -= 1; }

    if (vx !== 0 || vy !== 0) {
      var len = Math.hypot(vx, vy);
      pos.x = clamp(pos.x + (vx / len) * speed * dt, 0.5, GRID_W - 0.5);
      pos.y = clamp(pos.y + (vy / len) * speed * dt, 0.5, GRID_H - 0.5);
      moved = true;
    } else if (targetPos) {
      var dx = targetPos.x - pos.x;
      var dy = targetPos.y - pos.y;
      var dist = Math.hypot(dx, dy);
      if (dist < 0.14) {
        pos.x = targetPos.x;
        pos.y = targetPos.y;
        targetPos = null;
        window.SimLab.State.save();
        if (pendingBuildingId) {
          var bObj = window.SimLab.DATA.buildings.find(function (b) { return b.id === pendingBuildingId; });
          pendingBuildingId = null;
          if (bObj && hooks.onEnterBuilding) {
            hooks.onEnterBuilding(bObj);
          }
        }
      } else {
        var step = Math.min(dist, speed * dt);
        pos.x += (dx / dist) * step;
        pos.y += (dy / dist) * step;
        moved = true;
      }
    }

    if (moved) {
      walkPhase += dt * 14;
    } else {
      walkPhase = 0;
    }
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function loop(now) {
    var dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    animTime += dt;

    updateMovement(dt);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function render() {
    if (!ctx || !canvas) return;
    var w = canvas.width / dpr;
    var h = canvas.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    /* Fundo Céu / Pátio limpo */
    var bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, "#e2ecf8");
    bgGrad.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    drawCampusBase();
    drawRoads();
    drawTreesAndProps();

    /* Camada do Diagrama Espaguete (abaixo do avatar/etiquetas para boa leitura) */
    var st = window.SimLab.State.get();
    if (st.overlays && st.overlays.spaghetti) {
      drawSpaghettiOverlay(st.progress.layoutFixed);
    }

    /* Renderiza prédios + avatar ordenados por profundidade (Painter's Algorithm) */
    var renderList = [];
    window.SimLab.DATA.buildings.forEach(function (b) {
      renderList.push({
        type: "building",
        depth: b.gx + b.w * 0.5 + b.gy + b.d * 0.5,
        data: b
      });
    });
    renderList.push({
      type: "player",
      depth: st.playerPos.x + st.playerPos.y + 0.15,
      data: st.playerPos
    });

    renderList.sort(function (a, b) { return a.depth - b.depth; });

    renderList.forEach(function (item) {
      if (item.type === "building") {
        drawBuilding(item.data);
      } else {
        drawPlayer(item.data);
      }
    });

    /* Etiquetas e alertas por cima de tudo */
    window.SimLab.DATA.buildings.forEach(function (b) {
      drawBuildingLabelAndAlert(b);
    });

    /* Alvo de clique no chão */
    if (targetPos) {
      var tp = isoToScreen(targetPos.x, targetPos.y, 0.02);
      ctx.beginPath();
      ctx.ellipse(tp.x, tp.y, 10 + Math.sin(animTime * 8) * 3, 5 + Math.sin(animTime * 8) * 1.5, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(37, 99, 235, 0.75)";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    /* Tooltip do prédio sob o mouse */
    if (hoveredBuilding) {
      drawHoverCard(hoveredBuilding, w);
    }

    /* Legenda do Espaguete quando ativo */
    if (st.overlays && st.overlays.spaghetti) {
      drawSpaghettiLegend(st.progress.layoutFixed, w, h);
    }

    ctx.restore();
  }

  function drawIsoQuad(x1, y1, x2, y2, z, fill, stroke) {
    var p1 = isoToScreen(x1, y1, z);
    var p2 = isoToScreen(x2, y1, z);
    var p3 = isoToScreen(x2, y2, z);
    var p4 = isoToScreen(x1, y2, z);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.lineTo(p4.x, p4.y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  function drawCampusBase() {
    /* Espessura da plataforma (efeito maquete 3D) */
    var bl = isoToScreen(0, GRID_H, 0);
    var br = isoToScreen(GRID_W, GRID_H, 0);
    var tr = isoToScreen(GRID_W, 0, 0);
    var depthPx = 18;

    ctx.beginPath();
    ctx.moveTo(bl.x, bl.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(br.x, br.y + depthPx);
    ctx.lineTo(bl.x, bl.y + depthPx);
    ctx.closePath();
    ctx.fillStyle = "#64748b";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(br.x, br.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(tr.x, tr.y + depthPx);
    ctx.lineTo(br.x, br.y + depthPx);
    ctx.closePath();
    ctx.fillStyle = "#475569";
    ctx.fill();

    /* Gramado perimetral */
    drawIsoQuad(0, 0, GRID_W, GRID_H, 0, "#bbf7d0", "#86efac");
    /* Pátio industrial de concreto */
    drawIsoQuad(0.55, 0.55, GRID_W - 0.55, GRID_H - 0.55, 0.01, "#e2e8f0", "#cbd5e1");

    /* Grade sutil do pátio */
    ctx.strokeStyle = "rgba(148, 163, 184, 0.25)";
    ctx.lineWidth = 1;
    for (var x = 1; x < GRID_W; x++) {
      var s1 = isoToScreen(x, 0.6, 0.01);
      var s2 = isoToScreen(x, GRID_H - 0.6, 0.01);
      ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();
    }
    for (var y = 1; y < GRID_H; y++) {
      var r1 = isoToScreen(0.6, y, 0.01);
      var r2 = isoToScreen(GRID_W - 0.6, y, 0.01);
      ctx.beginPath(); ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.stroke();
    }
  }

  function drawRoads() {
    /* Avenida principal horizontal */
    drawIsoQuad(0.6, 5.2, GRID_W - 0.6, 6.1, 0.02, "#64748b");
    /* Via vertical esquerda (Portaria <-> Almoxarifado) */
    drawIsoQuad(4.0, 1.4, 4.7, 9.2, 0.02, "#64748b");
    /* Via vertical direita (Galpão <-> Manutenção/Lab 4.0) */
    drawIsoQuad(8.2, 2.2, 8.75, 6.2, 0.02, "#64748b");

    /* Faixa tracejada amarela central */
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 1.6;
    var a1 = isoToScreen(0.8, 5.65, 0.03);
    var a2 = isoToScreen(GRID_W - 0.8, 5.65, 0.03);
    ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();

    var v1 = isoToScreen(4.35, 1.6, 0.03);
    var v2 = isoToScreen(4.35, 9.0, 0.03);
    ctx.beginPath(); ctx.moveTo(v1.x, v1.y); ctx.lineTo(v2.x, v2.y); ctx.stroke();
    ctx.restore();

    /* Faixa de pedestre na entrada */
    for (var i = 0; i < 4; i++) {
      drawIsoQuad(4.08 + i * 0.15, 8.5, 4.16 + i * 0.15, 8.95, 0.03, "#f8fafc");
    }

    /* Faixa verde 5S ao redor do Galpão quando 5S estiver concluído */
    if (window.SimLab.State.get().progress.fiveSCompleted) {
      drawIsoQuad(4.75, 2.95, 8.55, 5.95, 0.025, null, "#10b981");
    }
  }

  function drawTreesAndProps() {
    var trees = [
      { x: 0.9, y: 1.0 }, { x: 1.3, y: 8.8 }, { x: 11.1, y: 1.1 },
      { x: 11.2, y: 8.8 }, { x: 0.9, y: 4.7 }, { x: 11.1, y: 5.0 }
    ];
    trees.forEach(function (t) {
      var p = isoToScreen(t.x, t.y, 0.05);
      ctx.fillStyle = "rgba(15,23,42,0.16)";
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 2, 10, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#78350f";
      ctx.fillRect(p.x - 2.5, p.y - 10, 5, 11);
      ctx.fillStyle = "#16a34a";
      ctx.beginPath(); ctx.arc(p.x, p.y - 15, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.beginPath(); ctx.arc(p.x - 3, p.y - 18, 7, 0, Math.PI * 2); ctx.fill();
    });

    /* Letreiro na entrada do Parque */
    var gate = isoToScreen(5.6, 9.25, 0.05);
    ctx.save();
    ctx.fillStyle = "#0f172a";
    ctx.font = "700 11px Inter, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("NORTEMETAIS • PARQUE INDUSTRIAL", gate.x, gate.y + 4);
    ctx.restore();
  }

  function drawBuilding(b) {
    var accessible = isBuildingAccessible(b);
    var isHovered = hoveredBuilding && hoveredBuilding.id === b.id;
    var x1 = b.gx, y1 = b.gy, x2 = b.gx + b.w, y2 = b.gy + b.d, h = b.h;

    ctx.save();
    if (!accessible) {
      ctx.globalAlpha = 0.62;
    }

    /* Sombra projetada */
    drawIsoQuad(x1 + 0.18, y1 + 0.18, x2 + 0.25, y2 + 0.25, 0.015, "rgba(15, 23, 42, 0.15)");

    var pTopN = isoToScreen(x1, y1, h);
    var pTopE = isoToScreen(x2, y1, h);
    var pTopS = isoToScreen(x2, y2, h);
    var pTopW = isoToScreen(x1, y2, h);

    var pBotE = isoToScreen(x2, y1, 0);
    var pBotS = isoToScreen(x2, y2, 0);
    var pBotW = isoToScreen(x1, y2, 0);

    /* Parede Esquerda (Frontal Oeste) */
    ctx.beginPath();
    ctx.moveTo(pTopW.x, pTopW.y);
    ctx.lineTo(pTopS.x, pTopS.y);
    ctx.lineTo(pBotS.x, pBotS.y);
    ctx.lineTo(pBotW.x, pBotW.y);
    ctx.closePath();
    ctx.fillStyle = b.wallLeft;
    ctx.fill();
    ctx.strokeStyle = "rgba(15, 23, 42, 0.18)";
    ctx.lineWidth = 1;
    ctx.stroke();

    /* Parede Direita (Frontal Leste) */
    ctx.beginPath();
    ctx.moveTo(pTopS.x, pTopS.y);
    ctx.lineTo(pTopE.x, pTopE.y);
    ctx.lineTo(pBotE.x, pBotE.y);
    ctx.lineTo(pBotS.x, pBotS.y);
    ctx.closePath();
    ctx.fillStyle = b.wallRight;
    ctx.fill();
    ctx.stroke();

    /* Porta industrial na parede esquerda */
    var d1 = isoToScreen(x1 + b.w * 0.36, y2, 0.02);
    var d2 = isoToScreen(x1 + b.w * 0.64, y2, 0.02);
    var d3 = isoToScreen(x1 + b.w * 0.64, y2, Math.min(0.85, h * 0.55));
    var d4 = isoToScreen(x1 + b.w * 0.36, y2, Math.min(0.85, h * 0.55));
    ctx.beginPath();
    ctx.moveTo(d1.x, d1.y); ctx.lineTo(d2.x, d2.y); ctx.lineTo(d3.x, d3.y); ctx.lineTo(d4.x, d4.y);
    ctx.closePath();
    ctx.fillStyle = accessible ? "#334155" : "#94a3b8";
    ctx.fill();

    /* Janelas na parede direita */
    for (var wIdx = 0; wIdx < 2; wIdx++) {
      var wy = y1 + b.d * (0.22 + wIdx * 0.42);
      var j1 = isoToScreen(x2, wy, h * 0.42);
      var j2 = isoToScreen(x2, wy + b.d * 0.25, h * 0.42);
      var j3 = isoToScreen(x2, wy + b.d * 0.25, h * 0.72);
      var j4 = isoToScreen(x2, wy, h * 0.72);
      ctx.beginPath();
      ctx.moveTo(j1.x, j1.y); ctx.lineTo(j2.x, j2.y); ctx.lineTo(j3.x, j3.y); ctx.lineTo(j4.x, j4.y);
      ctx.closePath();
      ctx.fillStyle = "#38bdf8";
      ctx.fill();
    }

    /* Telhado */
    ctx.beginPath();
    ctx.moveTo(pTopN.x, pTopN.y);
    ctx.lineTo(pTopE.x, pTopE.y);
    ctx.lineTo(pTopS.x, pTopS.y);
    ctx.lineTo(pTopW.x, pTopW.y);
    ctx.closePath();
    ctx.fillStyle = b.roofColor;
    ctx.fill();
    ctx.strokeStyle = isHovered ? "#facc15" : "rgba(255,255,255,0.45)";
    ctx.lineWidth = isHovered ? 3 : 1.5;
    ctx.stroke();

    /* Claraboias / detalhe no teto do Galpão */
    if (b.id === "galpao") {
      drawIsoQuad(x1 + 0.45, y1 + 0.45, x2 - 0.45, y1 + 0.95, h + 0.03, "rgba(255,255,255,0.28)");
      drawIsoQuad(x1 + 0.45, y2 - 0.95, x2 - 0.45, y2 - 0.45, h + 0.03, "rgba(255,255,255,0.28)");
    }

    ctx.restore();
  }

  function drawBuildingLabelAndAlert(b) {
    var st = window.SimLab.State.get();
    var accessible = isBuildingAccessible(b);
    var status = getBuildingAlertStatus(b);
    var isHovered = hoveredBuilding && hoveredBuilding.id === b.id;

    var center = isoToScreen(b.gx + b.w * 0.5, b.gy + b.d * 0.5, b.h + 0.65);
    var label = (accessible ? b.icon : "🔒") + " " + b.shortName;

    ctx.save();
    ctx.font = "600 11.5px Inter, system-ui, sans-serif";
    var tw = ctx.measureText(label).width;
    var padX = 10;
    var boxW = tw + padX * 2;
    var boxH = 24;
    var bx = center.x - boxW * 0.5;
    var by = center.y - boxH * 0.5 + (isHovered ? -4 : 0);

    roundRect(ctx, bx, by, boxW, boxH, 12);
    ctx.fillStyle = isHovered ? "#0f172a" : (accessible ? "rgba(255,255,255,0.94)" : "rgba(241,245,249,0.88)");
    ctx.fill();
    ctx.strokeStyle = isHovered ? "#facc15" : "rgba(15,23,42,0.16)";
    ctx.lineWidth = isHovered ? 2 : 1;
    ctx.stroke();

    ctx.fillStyle = isHovered ? "#ffffff" : "#0f172a";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, center.x, by + boxH * 0.5 + 0.5);

    /* Beacon de alerta ou concluído (se camada Alertas estiver ligada) */
    if (st.overlays && st.overlays.alerts && accessible) {
      var badgeX = bx + boxW - 2;
      var badgeY = by - 2;
      if (status === "alert") {
        var pulse = 1 + Math.sin(animTime * 6) * 0.18;
        ctx.beginPath();
        ctx.arc(badgeX, badgeY, 9 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(239, 68, 68, 0.28)";
        ctx.fill();

        ctx.beginPath();
        ctx.arc(badgeX, badgeY, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = "#ef4444";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 10px Inter, sans-serif";
        ctx.fillText("!", badgeX, badgeY + 0.5);
      } else if (status === "ok") {
        ctx.beginPath();
        ctx.arc(badgeX, badgeY, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = "#10b981";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 9.5px Inter, sans-serif";
        ctx.fillText("✓", badgeX, badgeY + 0.5);
      }
    }

    ctx.restore();
  }

  function drawPlayer(pos) {
    var st = window.SimLab.State.get();
    var av = st.avatar;
    var hasEpi = st.progress.epiReady;
    var bob = Math.abs(Math.sin(walkPhase)) * 4;
    var p = isoToScreen(pos.x, pos.y, 0.04);

    ctx.save();
    /* Sombra no piso */
    ctx.fillStyle = "rgba(15, 23, 42, 0.25)";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 1, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    var py = p.y - bob;

    /* Pernas */
    ctx.fillStyle = "#334155";
    ctx.fillRect(p.x - 5, py - 11, 4, 11);
    ctx.fillRect(p.x + 1, py - 11, 4, 11);

    /* Tronco / Uniforme */
    roundRect(ctx, p.x - 8, py - 26, 16, 16, 5);
    ctx.fillStyle = av.uniform || "#1d4ed8";
    ctx.fill();

    /* Colete refletivo se EPI pronto */
    if (hasEpi) {
      ctx.fillStyle = "#84cc16";
      ctx.fillRect(p.x - 7, py - 25, 4, 14);
      ctx.fillRect(p.x + 3, py - 25, 4, 14);
    }

    /* Cabeça */
    ctx.beginPath();
    ctx.arc(p.x, py - 33, 8, 0, Math.PI * 2);
    ctx.fillStyle = av.skin || "#d99b6c";
    ctx.fill();

    /* Capacete ou Cabelo */
    if (hasEpi) {
      ctx.beginPath();
      ctx.arc(p.x, py - 35, 8.8, Math.PI, 0);
      ctx.fillStyle = "#facc15";
      ctx.fill();
      ctx.fillRect(p.x - 10, py - 36, 20, 2.5);
    } else {
      ctx.beginPath();
      ctx.arc(p.x, py - 35, 8.2, Math.PI * 1.05, -0.05);
      ctx.fillStyle = av.hairColor || "#1e293b";
      ctx.fill();
    }

    /* Nome da Squad flutuando discretamente abaixo */
    ctx.font = "700 10px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#0f172a";
    ctx.fillText(st.user.name || "Aprendiz", p.x, p.y + 15);
    ctx.restore();
  }

  function drawSpaghettiOverlay(isOptimized) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (!isOptimized) {
      /* Fluxo caótico (185m/turno) cruzando várias vezes */
      var chaoticPaths = [
        [[2.7, 4.3], [4.3, 4.5], [4.3, 5.6], [6.5, 5.6], [6.5, 4.4]],
        [[6.5, 4.4], [4.3, 5.6], [3.1, 7.6], [4.3, 5.6], [2.7, 4.3]],
        [[2.7, 4.3], [6.2, 7.2], [7.2, 5.6], [6.5, 4.4]],
        [[6.5, 4.4], [8.3, 5.6], [4.3, 5.6], [2.7, 4.3]]
      ];
      ctx.strokeStyle = "rgba(239, 68, 68, 0.85)";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.lineDashOffset = -animTime * 28;

      chaoticPaths.forEach(function (path) {
        ctx.beginPath();
        path.forEach(function (pt, idx) {
          var s = isoToScreen(pt[0], pt[1], 0.12);
          if (idx === 0) ctx.moveTo(s.x, s.y);
          else ctx.lineTo(s.x, s.y);
        });
        ctx.stroke();
      });
    } else {
      /* Fluxo Celular Otimizado (62m/turno, direto e limpo) */
      var cleanPath = [[3.8, 3.3], [4.8, 3.3], [5.8, 4.4], [6.8, 6.4]];
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 4.5;
      ctx.setLineDash([12, 6]);
      ctx.lineDashOffset = -animTime * 32;

      ctx.beginPath();
      cleanPath.forEach(function (pt, idx) {
        var s = isoToScreen(pt[0], pt[1], 0.14);
        if (idx === 0) ctx.moveTo(s.x, s.y);
        else ctx.lineTo(s.x, s.y);
      });
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSpaghettiLegend(isOptimized, w, h) {
    ctx.save();
    var bw = 270;
    var bh = 48;
    var x = 14;
    var y = h - bh - 14;
    roundRect(ctx, x, y, bw, bh, 10);
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fill();
    ctx.fillStyle = isOptimized ? "#34d399" : "#f87171";
    ctx.font = "700 11.5px Inter, sans-serif";
    ctx.fillText(
      isOptimized ? "🟢 Diagrama Espaguete: OTIMIZADO" : "🔴 Diagrama Espaguete: CAÓTICO",
      x + 12,
      y + 19
    );
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "500 11px Inter, sans-serif";
    ctx.fillText(
      isOptimized ? "62 m/turno (-66% movimentação celular)" : "185 m/turno • Cruzamentos e atrasos no fluxo",
      x + 12,
      y + 36
    );
    ctx.restore();
  }

  function drawHoverCard(b, canvasW) {
    var accessible = isBuildingAccessible(b);
    var cardW = Math.min(310, canvasW - 28);
    var cardH = 66;
    var x = canvasW - cardW - 14;
    var y = 14;

    ctx.save();
    roundRect(ctx, x, y, cardW, cardH, 12);
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 13px Inter, sans-serif";
    ctx.fillText(b.icon + " " + b.name, x + 12, y + 22);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "500 11px Inter, sans-serif";
    var desc = b.desc.length > 48 ? b.desc.slice(0, 47) + "…" : b.desc;
    ctx.fillText(desc, x + 12, y + 40);

    ctx.fillStyle = accessible ? "#38bdf8" : "#fbbf24";
    ctx.font = "600 10.5px Inter, sans-serif";
    ctx.fillText(
      accessible
        ? "Clique para caminhar até a entrada e abrir o laboratório →"
        : (b.available ? "Bloqueado: libere o Encontro " + b.minEncounter + " na Prancheta" : "Previsto para as próximas entregas modulares"),
      x + 12,
      y + 56
    );
    ctx.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.lineTo(x + w - r, y);
    c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r);
    c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  return {
    init: init,
    resize: resize,
    walkToBuilding: walkToBuilding,
    isBuildingAccessible: isBuildingAccessible
  };
})();