window.SimLab = window.SimLab || {};

(function () {
  function shadeHex(hex, amount) {
    const clean = (hex || "#64748b").replace("#", "");
    const num = parseInt(clean, 16);
    if (Number.isNaN(num)) return hex;
    const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (num & 255) + amount));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function drawPortrait(canvas, st) {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const w = canvas.width;
    const h = canvas.height;
    const av = st.avatar || {};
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

    if (av.outfitStyle === "harness" || av.outfitStyle === "overall") {
      ctx.fillStyle = "#9a4e26";
      ctx.beginPath();
      ctx.roundRect(84, 153, 13, 102, 4);
      ctx.roundRect(143, 153, 13, 102, 4);
      ctx.fill();
    }

    if (av.vest) {
      ctx.fillStyle = "rgba(132, 204, 22, 0.88)";
      ctx.fillRect(120 - waistW / 2, 176, waistW, 74);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(120 - waistW / 2, 198, waistW, 7);
      ctx.fillRect(120 - waistW / 2, 222, waistW, 7);
    }

    if (av.badge) {
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.roundRect(131, 184, 16, 22, 2);
      ctx.fill();
      ctx.fillStyle = "#0284c7";
      ctx.fillRect(131, 184, 16, 6);
    }

    if (av.toolBelt) {
      ctx.fillStyle = "#9a4e26";
      ctx.beginPath();
      ctx.roundRect(120 - waistW / 2 - 4, 246, waistW + 8, 18, 6);
      ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.beginPath();
      ctx.roundRect(108, 245, 24, 20, 4);
      ctx.fill();
    }

    const faceGrad = ctx.createRadialGradient(112, 88, 8, 120, 96, 46);
    faceGrad.addColorStop(0, skinHighlight);
    faceGrad.addColorStop(0.65, skin);
    faceGrad.addColorStop(1, skinShadow);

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
    };
    drawEye(102);
    drawEye(138);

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
      ctx.beginPath();
      ctx.roundRect(72, 84, 11, 24, 5);
      ctx.roundRect(157, 84, 11, 24, 5);
      ctx.fill();
    }

    if (!st.equippedEpis || st.equippedEpis.capacete !== false) {
      const hGrad = ctx.createLinearGradient(74, 24, 166, 74);
      hGrad.addColorStop(0, helmetLight);
      hGrad.addColorStop(0.5, helmet);
      hGrad.addColorStop(1, helmetDark);
      ctx.fillStyle = hGrad;
      ctx.beginPath();
      ctx.moveTo(76, 68);
      ctx.bezierCurveTo(74, 30, 166, 30, 164, 68);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = helmetLight;
      ctx.beginPath();
      ctx.roundRect(112, 26, 16, 40, 6);
      ctx.fill();
      ctx.fillStyle = helmetDark;
      ctx.beginPath();
      ctx.ellipse(120, 69, 48, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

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
    const H = targetHeightPx || 140;
    const scale = H / 160;
    const av = st.avatar || {};
    const isFemale = av.gender === "female";

    const walking = st.player.walkCycle > 0;
    const phase = walking ? st.player.walkCycle : 0;
    const stride = walking ? Math.sin(phase) : 0;
    const bob = walking ? Math.abs(Math.cos(phase)) * 3.2 : Math.sin(timeSec * 2.2) * 0.8;

    const dir = Math.cos(st.player.angle) < -0.12 ? -1 : 1;
    const facingAway = Math.sin(st.player.angle) < -0.22;

    const skin = av.skinTone || "#dca37c";
    const skinDark = shadeHex(skin, -30);
    const skinLight = shadeHex(skin, 18);
    const hair = av.hairColor || "#1b1918";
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

    const sh = ctx.createRadialGradient(0, 2, 3, 0, 2, 34);
    sh.addColorStop(0, "rgba(0, 0, 0, 0.65)");
    sh.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 2, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bob);

    const drawLeg = (hipX, swing, isBackLeg) => {
      const footX = hipX + swing * 15 * dir;
      const footY = -Math.max(0, -swing * 6.5);
      const kneeX = (hipX + footX) * 0.5 + (facingAway ? -2.5 : 4.2) * dir;
      const kneeY = -41 + footY * 0.35;
      const legColor = isBackLeg ? pantsDark : pants;
      drawLimbSegment(ctx, hipX, -74, kneeX, kneeY, isFemale ? 6.4 : 7.4, isFemale ? 5.6 : 6.4, legColor, outline);
      drawLimbSegment(ctx, kneeX, kneeY, footX, footY - 8, isFemale ? 5.0 : 5.8, 4.6, legColor, outline);

      ctx.save();
      ctx.translate(footX, footY);
      ctx.fillStyle = st.equippedEpis && st.equippedEpis.botina ? "#111827" : "#334155";
      ctx.beginPath();
      ctx.roundRect(dir > 0 ? -6 : -14, -9, 20, 9, 3);
      ctx.fill();
      ctx.restore();
    };
    drawLeg(-5.2 * dir, -stride, true);
    drawLeg(5.2 * dir, stride, false);

    const drawArm = (shoulderX, swing, isFrontArm) => {
      const handX = shoulderX - swing * 15 * dir;
      const handY = -78 - Math.abs(swing) * 3.5;
      const elbowX = (shoulderX + handX) * 0.5 - (facingAway ? -3 : 4) * dir;
      const elbowY = -101;
      const armSkin = isFrontArm ? skin : skinDark;
      drawLimbSegment(ctx, elbowX, elbowY, handX, handY, isFemale ? 3.6 : 4.4, 3.2, armSkin, outline);
      drawLimbSegment(ctx, shoulderX, -124, elbowX, elbowY, isFemale ? 5.0 : 6.0, isFemale ? 4.4 : 5.4, isFrontArm ? clothLight : clothDark, outline);

      ctx.fillStyle = st.equippedEpis && st.equippedEpis.luvas ? "#f59e0b" : armSkin;
      ctx.beginPath();
      ctx.ellipse(handX, handY + 2, 4.2, 5.2, 0.15 * dir, 0, Math.PI * 2);
      ctx.fill();
    };
    drawArm(-13 * dir, stride, false);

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

    if (av.outfitStyle === "harness" || av.outfitStyle === "overall") {
      ctx.fillStyle = "#9a4e26";
      ctx.fillRect(-9.5, -127, 4.2, 53);
      ctx.fillRect(5.3, -127, 4.2, 53);
    }

    if (av.vest) {
      ctx.fillStyle = "rgba(132, 204, 22, 0.92)";
      ctx.fillRect(-waistHalf, -122, waistHalf * 2, 46);
    }

    if (av.toolBelt) {
      ctx.fillStyle = "#854d0e";
      ctx.fillRect(-hipHalf, -77, hipHalf * 2, 6.5);
    }

    ctx.fillStyle = skinDark;
    ctx.fillRect(-3.2, -135, 6.4, 9);

    if (av.hairStyle === "wavy" || av.hairStyle === "curly") {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.ellipse(-5.5 * dir, -133, 7.5, 15, 0.14 * dir, 0, Math.PI * 2);
      ctx.fill();
    }

    const headGrad = ctx.createRadialGradient(-3 * dir, -147, 2, 0, -144, 12);
    headGrad.addColorStop(0, skinLight);
    headGrad.addColorStop(0.65, skin);
    headGrad.addColorStop(1, skinDark);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(0, -144, 9.6, 11.2, 0, 0, Math.PI * 2);
    ctx.fill();

    if (facingAway) {
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -145, 9.8, Math.PI * 0.85, Math.PI * 2.15);
      ctx.fill();
    } else {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(5.2 * dir, -144, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hair;
      ctx.beginPath();
      ctx.arc(0, -146, 9.8, Math.PI * 0.92, Math.PI * 2.08);
      ctx.fill();
      if (st.equippedEpis && st.equippedEpis.oculos) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.72)";
        ctx.fillRect(dir > 0 ? 0.5 : -8.5, -146.5, 8.5, 4.2);
      }
    }

    if (st.equippedEpis && st.equippedEpis.capacete) {
      ctx.fillStyle = helmet;
      ctx.beginPath();
      ctx.arc(0, -148, 10.6, Math.PI, 0);
      ctx.lineTo(dir > 0 ? 14.5 : 10.5, -147);
      ctx.lineTo(dir > 0 ? -10.5 : -14.5, -147);
      ctx.closePath();
      ctx.fill();
    }

    drawArm(13 * dir, -stride, true);
    ctx.restore();
  }

  window.SimLab.AvatarRenderer = {
    drawPortrait,
    drawWorldCharacter
  };
})();