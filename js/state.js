window.SimLab = window.SimLab || {};

(function () {
  const STORAGE_KEY = "nortemetais_simlab_gta_v4";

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
    completedEncounters: {},
    activeSector: null,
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
      y: 0.62,
      targetX: 0.34,
      targetY: 0.62,
      angle: 0.6,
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
      state.avatar = Object.assign(defaultState().avatar, parsed.avatar || {});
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

  function shadeHex(hex, amount) {
    const clean = (hex || "#64748b").replace("#", "");
    const num = parseInt(clean, 16);
    if (Number.isNaN(num)) return hex;
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (num & 255) + amount));
    return `rgb(${r}, ${g}, ${b})`;
  }

  /* =========================================================================
     1. RETRATO 3D ILUSTRADO (ESTUDIO DE AVATAR + FOTO DO HUD)
     ========================================================================= */
  function drawPortrait(canvas, st) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const av = st.avatar || defaultState().avatar;
    const isFemale = av.gender === "female";

    const skin = av.skinTone || "#dca37c";
    const skinShadow = shadeHex(skin, -34);
    const skinHighlight = shadeHex(skin, 22);
    const hair = av.hairColor || "#1b1918";
    const hairLight = shadeHex(hair, 32);
    const cloth = av.uniformColor || "#94a3b8";
    const clothDark = shadeHex(cloth, -36);
    const clothLight = shadeHex(cloth, 26);
    const helmet = av.helmetColor || "#f97316";
    const helmetDark = shadeHex(helmet, -38);
    const helmetLight = shadeHex(helmet, 36);

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.scale(w / 240, h / 280);

    const bgGrad = ctx.createLinearGradient(0, 0, 0, 280);
    bgGrad.addColorStop(0, "#f59e0b");
    bgGrad.addColorStop(0.45, "#78350f");
    bgGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 240, 280);

    ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
    ctx.fillRect(14, 35, 36, 245);
    ctx.fillRect(190, 28, 38, 252);

    const halo = ctx.createRadialGradient(120, 95, 10, 120, 95, 115);
    halo.addColorStop(0, "rgba(254, 243, 199, 0.55)");
    halo.addColorStop(1, "rgba(254, 243, 199, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 240, 280);

    if (av.hairStyle === "wavy" || av.hairStyle === "curly") {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.moveTo(74, 88);
      ctx.bezierCurveTo(56, 125, 58, 168, 76, 185);
      ctx.quadraticCurveTo(120, 195, 164, 185);
      ctx.bezierCurveTo(182, 168, 184, 125, 166, 88);
      ctx.closePath();
      ctx.fill();
    } else if (av.hairStyle === "bun") {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(154, 72, 20, 0, Math.PI * 2);
      ctx.fill();
    }

    const armGrad = ctx.createLinearGradient(45, 165, 195, 245);
    armGrad.addColorStop(0, skinHighlight);
    armGrad.addColorStop(0.6, skin);
    armGrad.addColorStop(1, skinShadow);
    ctx.strokeStyle = armGrad;
    ctx.lineWidth = isFemale ? 18 : 22;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    ctx.beginPath();
    ctx.moveTo(76, 168);
    ctx.lineTo(44, 212);
    ctx.lineTo(78, 246);
    ctx.moveTo(164, 168);
    ctx.lineTo(196, 212);
    ctx.lineTo(162, 246);
    ctx.stroke();

    if (st.equippedEpis && st.equippedEpis.luvas) {
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(78, 246, 11, 0, Math.PI * 2);
      ctx.arc(162, 246, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    if (av.watch) {
      ctx.save();
      ctx.translate(177, 231);
      ctx.rotate(-0.65);
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.roundRect(-11, -5, 22, 10, 3);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(-5, -3.5, 10, 7);
      ctx.restore();
    }

    const neckW = isFemale ? 22 : 28;
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(120 - neckW / 2, 126, neckW, 38, 8);
    ctx.fill();
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(120, 134, neckW * 0.52, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    const shoulderW = isFemale ? 92 : 108;
    const waistW = isFemale ? 68 : 88;
    const torsoGrad = ctx.createLinearGradient(120 - shoulderW / 2, 152, 120 + shoulderW / 2, 275);
    torsoGrad.addColorStop(0, clothLight);
    torsoGrad.addColorStop(0.55, cloth);
    torsoGrad.addColorStop(1, clothDark);

    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.moveTo(120 - shoulderW / 2, 160);
    ctx.quadraticCurveTo(120, 148, 120 + shoulderW / 2, 160);
    ctx.lineTo(120 + waistW / 2, 255);
    ctx.lineTo(120 + waistW / 2 + 8, 280);
    ctx.lineTo(120 - waistW / 2 - 8, 280);
    ctx.lineTo(120 - waistW / 2, 255);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.ellipse(74, 170, 16, 13, -0.5, 0, Math.PI * 2);
    ctx.ellipse(166, 170, 16, 13, 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = clothDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(120, 156, 20, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    if (av.outfitStyle === "harness" || av.outfitStyle === "overall") {
      ctx.fillStyle = "#9a4e26";
      ctx.strokeStyle = "#5c2b12";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(84, 153, 13, 102, 4);
      ctx.roundRect(143, 153, 13, 102, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#475569";
      ctx.fillRect(83, 174, 15, 7);
      ctx.fillRect(142, 174, 15, 7);
    }

    if (av.vest || (st.equippedEpis && Object.values(st.equippedEpis).filter(Boolean).length >= 4)) {
      ctx.fillStyle = "rgba(132, 204, 22, 0.88)";
      ctx.fillRect(120 - waistW / 2, 176, waistW, 74);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(120 - waistW / 2, 198, waistW, 7);
      ctx.fillRect(120 - waistW / 2, 222, waistW, 7);
    }

    if (av.badge) {
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(131, 184, 16, 22, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(131, 184, 16, 6);
    }

    if (av.toolBelt) {
      ctx.fillStyle = "#9a4e26";
      ctx.beginPath();
      ctx.roundRect(120 - waistW / 2 - 4, 246, waistW + 8, 18, 6);
      ctx.fill();
      ctx.fillStyle = "#7c3a18";
      ctx.beginPath();
      ctx.roundRect(120 + waistW / 2 - 14, 250, 22, 28, 5);
      ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(108, 245, 24, 20, 4);
      ctx.fill();
      ctx.stroke();
    }

    const faceGrad = ctx.createRadialGradient(112, 88, 8, 120, 96, 46);
    faceGrad.addColorStop(0, skinHighlight);
    faceGrad.addColorStop(0.65, skin);
    faceGrad.addColorStop(1, skinShadow);

    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(81, 98, 6, 10, -0.15, 0, Math.PI * 2);
    ctx.ellipse(159, 98, 6, 10, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.moveTo(84, 78);
    ctx.quadraticCurveTo(82, 118, 120, 134);
    ctx.quadraticCurveTo(158, 118, 156, 78);
    ctx.quadraticCurveTo(120, 62, 84, 78);
    ctx.closePath();
    ctx.fill();

    const drawEye = (ex) => {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(ex, 94, 8.5, isFemale ? 6.5 : 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#78350f";
      ctx.beginPath();
      ctx.arc(ex, 94.5, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(ex, 94.5, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 1.6, 92.8, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = isFemale ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.arc(ex, 94, 8.5, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    };

    drawEye(102);
    drawEye(138);

    ctx.strokeStyle = hair;
    ctx.lineWidth = isFemale ? 2.8 : 3.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(92, 84);
    ctx.quadraticCurveTo(102, 80, 111, 84);
    ctx.moveTo(129, 84);
    ctx.quadraticCurveTo(138, 80, 148, 84);
    ctx.stroke();

    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(120, 105, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isFemale ? "#9f1239" : "#7c2d12";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(120, 113, 11, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();

    if (st.equippedEpis && st.equippedEpis.oculos) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(87, 85, 66, 19, 6);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(81, 84);
    ctx.quadraticCurveTo(102, 66, 128, 74);
    ctx.quadraticCurveTo(148, 70, 159, 84);
    ctx.quadraticCurveTo(156, 56, 120, 54);
    ctx.quadraticCurveTo(84, 56, 81, 84);
    ctx.closePath();
    ctx.fill();

    if (st.equippedEpis && st.equippedEpis.auricular) {
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(72, 84, 11, 24, 5);
      ctx.roundRect(157, 84, 11, 24, 5);
      ctx.fill();
      ctx.stroke();
    }

    const showHelmet = !st.equippedEpis || st.equippedEpis.capacete !== false;
    if (showHelmet) {
      const hGrad = ctx.createLinearGradient(74, 24, 166, 74);
      hGrad.addColorStop(0, helmetLight);
      hGrad.addColorStop(0.5, helmet);
      hGrad.addColorStop(1, helmetDark);

      ctx.fillStyle = hGrad;
      ctx.strokeStyle = helmetDark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(76, 68);
      ctx.bezierCurveTo(74, 30, 166, 30, 164, 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = helmetLight;
      ctx.beginPath();
      ctx.roundRect(112, 26, 16, 40, 6);
      ctx.fill();

      ctx.fillStyle = helmetDark;
      ctx.beginPath();
      ctx.ellipse(120, 69, 48, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = helmet;
      ctx.beginPath();
      ctx.ellipse(120, 67, 46, 5.5, 0, 0, Math.PI);
      ctx.fill();
    }

    ctx.restore();
  }

  /* =========================================================================
     2. PERSONAGEM GTA ISOMÉTRICO REALISTA (PROPORÇÃO 1:7.5 + FRENTE/COSTAS)
     ========================================================================= */
  function drawLimbSegment(ctx, x1, y1, x2, y2, w1, w2, fill, outline) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);

    ctx.fillStyle = fill;
    ctx.strokeStyle = outline || "rgba(9, 13, 20, 0.78)";
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x1 + nx * w1, y1 + ny * w1);
    ctx.lineTo(x2 + nx * w2, y2 + ny * w2);
    ctx.arc(x2, y2, w2, angle + Math.PI * 0.5, angle - Math.PI * 0.5, true);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
    ctx.arc(x1, y1, w1, angle - Math.PI * 0.5, angle + Math.PI * 0.5, true);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function drawWorldCharacter(ctx, x, y, st, timeSec, targetHeightPx) {
    /* Base canônica = 160px de altura, escalada dinamicamente para targetHeightPx */
    const H = targetHeightPx || 140;
    const scale = H / 160;

    const av = st.avatar || defaultState().avatar;
    const isFemale = av.gender === "female";

    const walking = st.player.walkCycle > 0;
    const phase = walking ? st.player.walkCycle : 0;
    const stride = walking ? Math.sin(phase) : 0;
    const bob = walking ? Math.abs(Math.cos(phase)) * 3.2 : Math.sin(timeSec * 2.2) * 0.8;

    const cosA = Math.cos(st.player.angle);
    const sinA = Math.sin(st.player.angle);
    const dir = cosA < -0.12 ? -1 : 1; // -1 esquerda, +1 direita
    const facingAway = sinA < -0.22; // true = caminhando para o fundo (mostra costas)

    const skin = av.skinTone || "#dca37c";
    const skinDark = shadeHex(skin, -30);
    const skinLight = shadeHex(skin, 18);
    const hair = av.hairColor || "#1b1918";
    const hairLight = shadeHex(hair, 28);
    const cloth = av.uniformColor || "#94a3b8";
    const clothDark = shadeHex(cloth, -36);
    const clothLight = shadeHex(cloth, 26);
    const helmet = av.helmetColor || "#f97316";
    const helmetDark = shadeHex(helmet, -38);
    const helmetLight = shadeHex(helmet, 34);
    const pants = av.outfitStyle === "overall" ? clothDark : "#1e293b";
    const pantsDark = shadeHex(pants, -22);
    const outline = "rgba(8, 12, 18, 0.82)";

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    /* Sombra realista projetada no piso industrial (estilo GTA) */
    const sh = ctx.createRadialGradient(0, 2, 3, 0, 2, 34);
    sh.addColorStop(0, "rgba(0, 0, 0, 0.65)");
    sh.addColorStop(0.6, "rgba(0, 0, 0, 0.28)");
    sh.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bob);

    /* ===== 1. PERNAS VOLUMÉTRICAS (COXA + PANTURRILHA + BOTINA) ===== */
    const drawLeg = (hipX, swing, isBackLeg) => {
      const hipY = -74;
      const footX = hipX + swing * 15 * dir;
      const footY = -Math.max(0, -swing * 6.5);
      const kneeX = (hipX + footX) * 0.5 + (facingAway ? -2.5 : 4.2) * dir;
      const kneeY = -41 + footY * 0.35;

      const legColor = isBackLeg ? pantsDark : pants;
      const thighW = isFemale ? 6.4 : 7.4;
      const calfW = isFemale ? 5.0 : 5.8;

      /* Coxa */
      drawLimbSegment(ctx, hipX, hipY, kneeX, kneeY, thighW, calfW + 0.6, legColor, outline);
      /* Canela / Calça */
      drawLimbSegment(ctx, kneeX, kneeY, footX, footY - 8, calfW, 4.6, legColor, outline);

      /* Botina Industrial com Solado e Biqueira */
      const bootFill = st.equippedEpis.botina ? "#111827" : "#334155";
      ctx.save();
      ctx.translate(footX, footY);
      ctx.fillStyle = bootFill;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      if (dir > 0) {
        ctx.moveTo(-5, -10);
        ctx.lineTo(4, -10);
        ctx.quadraticCurveTo(13, -9, 14, -3);
        ctx.lineTo(14, 0);
        ctx.lineTo(-6, 0);
      } else {
        ctx.moveTo(5, -10);
        ctx.lineTo(-4, -10);
        ctx.quadraticCurveTo(-13, -9, -14, -3);
        ctx.lineTo(-14, 0);
        ctx.lineTo(6, 0);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Solado tratorado */
      ctx.fillStyle = "#090d14";
      ctx.fillRect(dir > 0 ? -6 : -14, -2.2, 20, 2.4);

      /* Detalhe refletivo da biqueira NR-6 */
      if (st.equippedEpis.botina) {
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(dir > 0 ? 7 : -11, -6.5, 4.5, 3);
      }
      ctx.restore();
    };

    drawLeg(-5.2 * dir, -stride, true);
    drawLeg(5.2 * dir, stride, false);

    /* ===== 2. BRAÇO DE TRÁS ===== */
    const drawArm = (shoulderX, swing, isFrontArm) => {
      const shoulderY = -124;
      const handX = shoulderX - swing * 15 * dir;
      const handY = -78 - Math.abs(swing) * 3.5;
      const elbowX = (shoulderX + handX) * 0.5 - (facingAway ? -3 : 4) * dir;
      const elbowY = -101;

      const bicepW = isFemale ? 4.4 : 5.4;
      const forearmW = isFemale ? 3.6 : 4.4;
      const armSkin = isFrontArm ? skin : skinDark;
      const sleeveFill = isFrontArm ? clothLight : clothDark;

      /* Antebraço */
      drawLimbSegment(ctx, elbowX, elbowY, handX, handY, forearmW, 3.2, armSkin, outline);

      /* Bíceps + Manga da camisa */
      const midX = (shoulderX + elbowX) * 0.55;
      const midY = (shoulderY + elbowY) * 0.55;
      drawLimbSegment(ctx, midX, midY, elbowX, elbowY, bicepW - 0.3, forearmW, armSkin, outline);
      drawLimbSegment(ctx, shoulderX, shoulderY, midX, midY, bicepW + 1.0, bicepW + 0.4, sleeveFill, outline);

      /* Smartwatch */
      if (isFrontArm && av.watch) {
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(handX, handY - 4, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(handX - 1.8, handY - 5.2, 3.6, 2.4);
      }

      /* Mão / Luva NR-6 */
      ctx.fillStyle = st.equippedEpis.luvas ? "#f59e0b" : armSkin;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(handX, handY + 2, 4.2, 5.2, 0.15 * dir, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    };

    drawArm(-13 * dir, stride, false);

    /* ===== 3. TRONCO ANATÔMICO (OMBRO, CINTURA, QUADRIL) ===== */
    const shoulderHalf = isFemale ? 14.5 : 17.5;
    const waistHalf = isFemale ? 10.5 : 13.5;
    const hipHalf = isFemale ? 13.0 : 14.2;

    const torsoGrad = ctx.createLinearGradient(-shoulderHalf, -128, shoulderHalf, -72);
    torsoGrad.addColorStop(0, clothLight);
    torsoGrad.addColorStop(0.55, cloth);
    torsoGrad.addColorStop(1, clothDark);

    ctx.fillStyle = torsoGrad;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-shoulderHalf, -126);
    ctx.quadraticCurveTo(0, -131, shoulderHalf, -126);
    ctx.lineTo(waistHalf, -94);
    ctx.lineTo(hipHalf, -72);
    ctx.lineTo(-hipHalf, -72);
    ctx.lineTo(-waistHalf, -94);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    /* Suspensório técnico (frente ou costas) */
    if (av.outfitStyle === "harness" || av.outfitStyle === "overall") {
      ctx.fillStyle = "#9a4e26";
      ctx.strokeStyle = "#451a03";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-9.5, -127, 4.2, 53, 1.5);
      ctx.roundRect(5.3, -127, 4.2, 53, 1.5);
      ctx.fill();
      ctx.stroke();

      if (facingAway) {
        /* Cruzamento traseiro do suspensório */
        ctx.fillRect(-7, -106, 14, 4);
      }
    }

    /* Colete Refletivo de Alta Visibilidade */
    if (av.vest || window.SimLab.State.getEpiCount() >= 4) {
      ctx.fillStyle = "rgba(132, 204, 22, 0.92)";
      ctx.beginPath();
      ctx.moveTo(-shoulderHalf + 2, -124);
      ctx.lineTo(shoulderHalf - 2, -124);
      ctx.lineTo(waistHalf + 1, -76);
      ctx.lineTo(-waistHalf - 1, -76);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(-waistHalf, -106, waistHalf * 2, 3.2);
      ctx.fillRect(-waistHalf, -94, waistHalf * 2, 3.2);
    }

    /* Crachá no peito (apenas de frente) */
    if (!facingAway && av.badge) {
      ctx.fillStyle = "#f8fafc";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 0.9;
      ctx.fillRect(4 * dir - 2, -114, 5, 7);
      ctx.strokeRect(4 * dir - 2, -114, 5, 7);
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(4 * dir - 2, -114, 5, 2);
    }

    /* Cinto de Ferramentas com Fivela ou Bolsas Traseiras */
    if (av.toolBelt) {
      ctx.fillStyle = "#854d0e";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(-hipHalf - 0.5, -77, (hipHalf + 0.5) * 2, 6.5, 2);
      ctx.fill();
      ctx.stroke();

      if (!facingAway) {
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(2.5 * dir - 2.5, -77.5, 5, 7.2);
      } else {
        ctx.fillStyle = "#713f12";
        ctx.fillRect(-9, -76, 6, 9);
        ctx.fillRect(3, -76, 6, 9);
      }
    }

    /* ===== 4. PESCOÇO & CABEÇA PROPORCIONAL (1:7.5) ===== */
    const neckW = isFemale ? 6.2 : 7.8;
    ctx.fillStyle = skinDark;
    ctx.fillRect(-neckW / 2, -135, neckW, 9);

    /* Cabelo longo atrás das costas (quando longo ondulado ou cacheado) */
    if (av.hairStyle === "wavy" || av.hairStyle === "curly") {
      ctx.fillStyle = hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (facingAway) {
        ctx.moveTo(-11, -148);
        ctx.quadraticCurveTo(-14, -124, -9, -110);
        ctx.quadraticCurveTo(0, -106, 9, -110);
        ctx.quadraticCurveTo(14, -124, 11, -148);
      } else {
        ctx.ellipse(-5.5 * dir, -133, 7.5, 15, 0.14 * dir, 0, Math.PI * 2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    /* Crânio / Rosto */
    const headGrad = ctx.createRadialGradient(-3 * dir, -147, 2, 0, -144, 12);
    headGrad.addColorStop(0, skinLight);
    headGrad.addColorStop(0.65, skin);
    headGrad.addColorStop(1, skinDark);

    ctx.fillStyle = headGrad;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(0, -144, 9.6, 11.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (facingAway) {
      /* Cabelo cobrindo a nuca quando está de costas */
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -145, 9.8, Math.PI * 0.85, Math.PI * 2.15);
      ctx.lineTo(7, -134);
      ctx.lineTo(-7, -134);
      ctx.closePath();
      ctx.fill();
    } else {
      /* Olho, sobrancelha e nariz na direção do olhar */
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(4.8 * dir, -144, 2.2, 1.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(5.2 * dir, -144, 1.25, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = hair;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2.8 * dir, -147);
      ctx.lineTo(6.8 * dir, -146.5);
      ctx.stroke();

      /* Franja / Cabelo frontal */
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -146, 9.8, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fill();

      /* Óculos de Proteção NR-6 */
      if (st.equippedEpis.oculos) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.72)";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.roundRect(dir > 0 ? 0.5 : -8.5, -146.5, 8.5, 4.2, 1.5);
        ctx.fill();
        ctx.stroke();
      }
    }

    /* Coque preso na nuca */
    if (av.hairStyle === "bun") {
      ctx.fillStyle = hair;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(facingAway ? 0 : -9.8 * dir, -146, 4.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    /* Abafador Auricular NR-6 / NR-15 */
    if (st.equippedEpis.auricular) {
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.2;
      if (facingAway) {
        ctx.beginPath();
        ctx.roundRect(-11.5, -148, 3.8, 7.5, 1.5);
        ctx.roundRect(7.7, -148, 3.8, 7.5, 1.5);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(-2.5 * dir - 2.5, -148, 5.2, 7.5, 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    /* Capacete de Segurança 3D com Nervura Central */
    if (st.equippedEpis.capacete) {
      const hGrad = ctx.createLinearGradient(-10, -158, 10, -147);
      hGrad.addColorStop(0, helmetLight);
      hGrad.addColorStop(0.55, helmet);
      hGrad.addColorStop(1, helmetDark);

      ctx.fillStyle = hGrad;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, -148, 10.6, Math.PI, 0);
      if (facingAway) {
        ctx.lineTo(11.5, -147);
        ctx.lineTo(-11.5, -147);
      } else {
        ctx.lineTo(dir > 0 ? 14.5 : 10.5, -147);
        ctx.lineTo(dir > 0 ? -10.5 : -14.5, -147);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Nervura superior */
      ctx.fillStyle = helmetLight;
      ctx.fillRect(-1.8, -158.2, 3.6, 9);
    }

    /* ===== 5. BRAÇO DA FRENTE ===== */
    drawArm(13 * dir, -stride, true);

    /* Indicador tático discreto acima da cabeça */
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.65 + pulse * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(0, -165);
    ctx.lineTo(-5, -172);
    ctx.lineTo(5, -172);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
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
        state.avatar = Object.assign(defaultState().avatar, parsed.avatar || {});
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

  window.SimLab.AvatarRenderer = {
    drawPortrait,
    drawWorldCharacter
  };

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