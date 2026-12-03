window.SimLab = window.SimLab || {};

(function () {
  const STORAGE_KEY = "nortemetais_simlab_gta_v3";

  const defaultState = () => ({
    squadName: "Squad Alpha",
    operatorName: "OP-01 • Aprendiz SENAI",
    avatar: {
      gender: "female", // 'female' | 'male'
      skinTone: "#dca37c",
      hairStyle: "wavy", // 'wavy' | 'bun' | 'short' | 'curly' | 'fade'
      hairColor: "#1b1918",
      outfitStyle: "harness", // 'harness' | 'coat' | 'polo' | 'overall'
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
     RENDERIZADOR DE RETRATO ESTILIZADO 3D/ILUSTRADO (ESTUDIO + HUD)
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

    /* Fundo atmosférico industrial com luz quente de fim de turno */
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 280);
    bgGrad.addColorStop(0, "#f59e0b");
    bgGrad.addColorStop(0.45, "#78350f");
    bgGrad.addColorStop(1, "#0f172a");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 240, 280);

    /* Silhueta de estruturas industriais desfocadas ao fundo */
    ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
    ctx.fillRect(14, 35, 36, 245);
    ctx.fillRect(190, 28, 38, 252);
    ctx.strokeStyle = "rgba(254, 243, 199, 0.22)";
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 45, 28, 180);
    ctx.strokeRect(194, 38, 30, 190);

    /* Luz radial atrás da cabeça */
    const halo = ctx.createRadialGradient(120, 95, 10, 120, 95, 115);
    halo.addColorStop(0, "rgba(254, 243, 199, 0.55)");
    halo.addColorStop(1, "rgba(254, 243, 199, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 240, 280);

    /* Cabelo traseiro (longo ondulado ou cacheado) */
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

    /* Braços na cintura (pose confiante) */
    const armGrad = ctx.createLinearGradient(45, 165, 195, 245);
    armGrad.addColorStop(0, skinHighlight);
    armGrad.addColorStop(0.6, skin);
    armGrad.addColorStop(1, skinShadow);
    ctx.strokeStyle = armGrad;
    ctx.lineWidth = isFemale ? 18 : 22;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    /* Braço esquerdo */
    ctx.beginPath();
    ctx.moveTo(76, 168);
    ctx.lineTo(44, 212);
    ctx.lineTo(78, 246);
    ctx.stroke();

    /* Braço direito */
    ctx.beginPath();
    ctx.moveTo(164, 168);
    ctx.lineTo(196, 212);
    ctx.lineTo(162, 246);
    ctx.stroke();

    /* Luvas NR-6 nas mãos se equipadas */
    if (st.equippedEpis && st.equippedEpis.luvas) {
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath();
      ctx.arc(78, 246, 11, 0, Math.PI * 2);
      ctx.arc(162, 246, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Relógio / Smartwatch no pulso direito */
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

    /* Pescoço com sombra sob o queixo */
    const neckW = isFemale ? 22 : 28;
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(120 - neckW / 2, 126, neckW, 38, 8);
    ctx.fill();
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(120, 134, neckW * 0.52, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    /* Tronco / Roupa Industrial */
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

    /* Mangas curtas / Jaleco */
    ctx.fillStyle = cloth;
    ctx.beginPath();
    ctx.ellipse(74, 170, 16, 13, -0.5, 0, Math.PI * 2);
    ctx.ellipse(166, 170, 16, 13, 0.5, 0, Math.PI * 2);
    ctx.fill();

    /* Gola da camiseta */
    ctx.strokeStyle = clothDark;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(120, 156, 20, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    /* Suspensório técnico de couro/lona (estilo referência) */
    if (av.outfitStyle === "harness" || av.outfitStyle === "overall") {
      ctx.fillStyle = "#9a4e26";
      ctx.strokeStyle = "#5c2b12";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(84, 153, 13, 102, 4);
      ctx.roundRect(143, 153, 13, 102, 4);
      ctx.fill();
      ctx.stroke();

      /* Presilhas metálicas no suspensório */
      ctx.fillStyle = "#475569";
      ctx.fillRect(83, 174, 15, 7);
      ctx.fillRect(142, 174, 15, 7);
    }

    /* Colete refletivo opcional */
    if (av.vest || (st.equippedEpis && Object.values(st.equippedEpis).filter(Boolean).length >= 4)) {
      ctx.fillStyle = "rgba(132, 204, 22, 0.88)";
      ctx.fillRect(120 - waistW / 2, 176, waistW, 74);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(120 - waistW / 2, 198, waistW, 7);
      ctx.fillRect(120 - waistW / 2, 222, waistW, 7);
    }

    /* Crachá SENAI / NorteMetais */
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

    /* Cinto de Ferramentas com Fivela Metálica */
    if (av.toolBelt) {
      ctx.fillStyle = "#9a4e26";
      ctx.beginPath();
      ctx.roundRect(120 - waistW / 2 - 4, 246, waistW + 8, 18, 6);
      ctx.fill();

      /* Bolso lateral de ferramentas */
      ctx.fillStyle = "#7c3a18";
      ctx.beginPath();
      ctx.roundRect(120 + waistW / 2 - 14, 250, 22, 28, 5);
      ctx.fill();

      /* Fivela central */
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(108, 245, 24, 20, 4);
      ctx.fill();
      ctx.stroke();
    }

    /* ===== ROSTO VOLUMÉTRICO 3D ===== */
    const faceGrad = ctx.createRadialGradient(112, 88, 8, 120, 96, 46);
    faceGrad.addColorStop(0, skinHighlight);
    faceGrad.addColorStop(0.65, skin);
    faceGrad.addColorStop(1, skinShadow);

    /* Orelhas */
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(81, 98, 6, 10, -0.15, 0, Math.PI * 2);
    ctx.ellipse(159, 98, 6, 10, 0.15, 0, Math.PI * 2);
    ctx.fill();

    /* Formato do rosto */
    ctx.fillStyle = faceGrad;
    ctx.beginPath();
    ctx.moveTo(84, 78);
    ctx.quadraticCurveTo(82, 118, 120, 134);
    ctx.quadraticCurveTo(158, 118, 156, 78);
    ctx.quadraticCurveTo(120, 62, 84, 78);
    ctx.closePath();
    ctx.fill();

    /* Rubor suave nas bochechas */
    ctx.fillStyle = isFemale ? "rgba(244, 63, 94, 0.16)" : "rgba(234, 88, 12, 0.10)";
    ctx.beginPath();
    ctx.ellipse(98, 106, 9, 5, 0, 0, Math.PI * 2);
    ctx.ellipse(142, 106, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    /* Olhos expressivos */
    const drawEye = (ex) => {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(ex, 94, 8.5, isFemale ? 6.5 : 5.5, 0, 0, Math.PI * 2);
      ctx.fill();

      /* Íris castanha com profundidade */
      ctx.fillStyle = "#78350f";
      ctx.beginPath();
      ctx.arc(ex, 94.5, 4.6, 0, Math.PI * 2);
      ctx.fill();

      /* Pupila + Brilho especular */
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(ex, 94.5, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ex - 1.6, 92.8, 1.5, 0, Math.PI * 2);
      ctx.fill();

      /* Cílios / Pálpebra */
      ctx.strokeStyle = "#1c1917";
      ctx.lineWidth = isFemale ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.arc(ex, 94, 8.5, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    };

    drawEye(102);
    drawEye(138);

    /* Sobrancelhas */
    ctx.strokeStyle = hair;
    ctx.lineWidth = isFemale ? 2.8 : 3.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(92, 84);
    ctx.quadraticCurveTo(102, 80, 111, 84);
    ctx.moveTo(129, 84);
    ctx.quadraticCurveTo(138, 80, 148, 84);
    ctx.stroke();

    /* Nariz sombreado */
    ctx.fillStyle = skinShadow;
    ctx.beginPath();
    ctx.ellipse(120, 105, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = skinHighlight;
    ctx.beginPath();
    ctx.arc(119, 103.5, 2, 0, Math.PI * 2);
    ctx.fill();

    /* Sorriso confiante */
    ctx.strokeStyle = isFemale ? "#9f1239" : "#7c2d12";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(120, 113, 11, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();

    /* Óculos de Segurança NR-6 */
    if (st.equippedEpis && st.equippedEpis.oculos) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.35)";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(87, 85, 66, 19, 6);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(94, 89);
      ctx.lineTo(106, 99);
      ctx.stroke();
    }

    /* Franja / Cabelo frontal */
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(81, 84);
    ctx.quadraticCurveTo(102, 66, 128, 74);
    ctx.quadraticCurveTo(148, 70, 159, 84);
    ctx.quadraticCurveTo(156, 56, 120, 54);
    ctx.quadraticCurveTo(84, 56, 81, 84);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = hairLight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(92, 72);
    ctx.quadraticCurveTo(112, 64, 134, 70);
    ctx.stroke();

    /* Abafador Auricular NR-6 */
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

    /* ===== CAPACETE DE ENGENHARIA 3D COM NERVURA CENTRAL (ESTILO REFERÊNCIA) ===== */
    const showHelmet = !st.equippedEpis || st.equippedEpis.capacete !== false;
    if (showHelmet) {
      const hGrad = ctx.createLinearGradient(74, 24, 166, 74);
      hGrad.addColorStop(0, helmetLight);
      hGrad.addColorStop(0.5, helmet);
      hGrad.addColorStop(1, helmetDark);

      /* Casco principal */
      ctx.fillStyle = hGrad;
      ctx.strokeStyle = helmetDark;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(76, 68);
      ctx.bezierCurveTo(74, 30, 166, 30, 164, 68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      /* Nervura central elevada (igual ao capacete da imagem) */
      ctx.fillStyle = helmetLight;
      ctx.beginPath();
      ctx.roundRect(112, 26, 16, 40, 6);
      ctx.fill();

      /* Aba frontal curva */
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
     RENDERIZADOR DO AVATAR 2.5D CAMINHANDO NO PÁTIO E NOS SETORES
     ========================================================================= */
  function drawWorldCharacter(ctx, x, y, st, timeSec, scale) {
    const s = scale || 1.0;
    const av = st.avatar || defaultState().avatar;
    const isFemale = av.gender === "female";

    const walking = st.player.walkCycle > 0;
    const stride = walking ? Math.sin(st.player.walkCycle) : 0;
    const bob = walking ? Math.abs(Math.cos(st.player.walkCycle)) * 2.5 : 0;
    const facingLeft = Math.cos(st.player.angle) < -0.15;
    const dir = facingLeft ? -1 : 1;

    const skin = av.skinTone || "#dca37c";
    const skinDark = shadeHex(skin, -28);
    const hair = av.hairColor || "#1b1918";
    const cloth = av.uniformColor || "#94a3b8";
    const clothDark = shadeHex(cloth, -34);
    const clothLight = shadeHex(cloth, 24);
    const helmet = av.helmetColor || "#f97316";
    const helmetDark = shadeHex(helmet, -36);

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    /* Sombra realista de contato no chão */
    const sh = ctx.createRadialGradient(0, 2, 2, 0, 2, 20);
    sh.addColorStop(0, "rgba(0,0,0,0.62)");
    sh.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 2, 20, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bob);

    /* Cabelo longo ondulado atrás das costas */
    if (av.hairStyle === "wavy" || av.hairStyle === "curly") {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.ellipse(-4.5 * dir, -43, 6.5, 11, 0.15 * dir, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Pernas com calça operacional + botinas */
    const pantsColor = av.outfitStyle === "overall" ? clothDark : "#1e293b";
    const drawLeg = (hipX, swing) => {
      const footX = hipX + swing * 7.5 * dir;
      const footY = -Math.max(0, -swing * 3.5);
      const kneeX = (hipX + footX) * 0.5 + 2.4 * dir;
      const kneeY = -12 + footY * 0.4;

      ctx.strokeStyle = pantsColor;
      ctx.lineWidth = isFemale ? 4.8 : 5.6;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(hipX, -22);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY - 3);
      ctx.stroke();

      /* Botina */
      ctx.fillStyle = st.equippedEpis.botina ? "#0f172a" : "#334155";
      ctx.beginPath();
      ctx.roundRect(footX - 3.5, footY - 4.8, 9, 5.2, 2);
      ctx.fill();
      if (st.equippedEpis.botina) {
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(footX + (dir > 0 ? 3 : -3.5), footY - 3.8, 2.5, 3);
      }
    };

    drawLeg(-3.2 * dir, -stride);
    drawLeg(3.2 * dir, stride);

    /* Braço de trás */
    const drawArm = (shoulderX, swing, isFront) => {
      const handX = shoulderX - swing * 7.2 * dir;
      const handY = -22 - Math.abs(swing) * 1.5;
      const elbowX = (shoulderX + handX) * 0.5 - 2 * dir;
      const elbowY = -31;

      /* Manga curta + antebraço */
      ctx.strokeStyle = skin;
      ctx.lineWidth = isFemale ? 3.8 : 4.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(shoulderX, -39);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(handX, handY);
      ctx.stroke();

      /* Manga da camisa */
      ctx.strokeStyle = clothLight;
      ctx.lineWidth = isFemale ? 4.6 : 5.4;
      ctx.beginPath();
      ctx.moveTo(shoulderX, -39);
      ctx.lineTo((shoulderX + elbowX) * 0.55, ( -39 + elbowY) * 0.55);
      ctx.stroke();

      /* Smartwatch no pulso da frente */
      if (isFront && av.watch) {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(handX - 2, handY - 3.5, 4, 2.5);
      }

      /* Mão / Luva */
      ctx.fillStyle = st.equippedEpis.luvas ? "#f59e0b" : skin;
      ctx.beginPath();
      ctx.arc(handX, handY, 2.8, 0, Math.PI * 2);
      ctx.fill();
    };

    drawArm(-7.2 * dir, stride, false);

    /* Tronco com silhueta ajustada ao sexo */
    const topW = isFemale ? 15 : 18;
    const botW = isFemale ? 13 : 16;
    const tGrad = ctx.createLinearGradient(-9, -42, 9, -21);
    tGrad.addColorStop(0, clothLight);
    tGrad.addColorStop(1, clothDark);
    ctx.fillStyle = tGrad;
    ctx.beginPath();
    ctx.moveTo(-topW / 2, -42);
    ctx.lineTo(topW / 2, -42);
    ctx.lineTo(botW / 2, -21);
    ctx.lineTo(-botW / 2, -21);
    ctx.closePath();
    ctx.fill();

    /* Suspensório de ferramentas */
    if (av.outfitStyle === "harness" || av.outfitStyle === "overall") {
      ctx.fillStyle = "#9a4e26";
      ctx.fillRect(-5.5, -42, 2.4, 20);
      ctx.fillRect(3.1, -42, 2.4, 20);
    }

    /* Colete refletivo */
    if (av.vest || window.SimLab.State.getEpiCount() >= 4) {
      ctx.fillStyle = "#84cc16";
      ctx.fillRect(-botW / 2, -39, botW, 17);
      ctx.fillStyle = "#f1f5f9";
      ctx.fillRect(-botW / 2, -33, botW, 2);
      ctx.fillRect(-botW / 2, -27, botW, 2);
    }

    /* Cinto de ferramentas */
    if (av.toolBelt) {
      ctx.fillStyle = "#9a4e26";
      ctx.fillRect(-botW / 2 - 1, -23, botW + 2, 3.2);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillRect(1.5 * dir - 1.5, -23.2, 3, 3.6);
    }

    /* Pescoço e Cabeça */
    ctx.fillStyle = skinDark;
    ctx.fillRect(-2.2, -45, 4.4, 4);

    const hGrad = ctx.createRadialGradient(-2 * dir, -52, 1, 0, -50, 8);
    hGrad.addColorStop(0, skin);
    hGrad.addColorStop(1, skinDark);
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.arc(0, -51, 7.2, 0, Math.PI * 2);
    ctx.fill();

    /* Coque preso */
    if (av.hairStyle === "bun") {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(-7.6 * dir, -52, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }

    /* Franja / Cabelo frontal */
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(0, -52.5, 7.3, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();

    /* Olho */
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(3.6 * dir, -51, 1.15, 0, Math.PI * 2);
    ctx.fill();

    /* Óculos NR-6 */
    if (st.equippedEpis.oculos) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.85)";
      ctx.fillRect(dir > 0 ? -1 : -6.5, -53, 8, 3.2);
    }

    /* Abafador NR-6 */
    if (st.equippedEpis.auricular) {
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.roundRect(-2.5, -53.5, 4.5, 5.5, 1.5);
      ctx.fill();
    }

    /* Capacete 3D com nervura */
    if (st.equippedEpis.capacete) {
      ctx.fillStyle = helmet;
      ctx.strokeStyle = helmetDark;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, -54, 8, Math.PI, 0);
      ctx.lineTo(dir > 0 ? 11 : 8, -53.2);
      ctx.lineTo(dir > 0 ? -8 : -11, -53.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    /* Braço da frente */
    drawArm(7.2 * dir, -stride, true);

    /* Seta tática acima do jogador */
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.65 + pulse * 0.35})`;
    ctx.beginPath();
    ctx.moveTo(0, -65);
    ctx.lineTo(-4, -70);
    ctx.lineTo(4, -70);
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