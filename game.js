(() => {
  "use strict";

  const CFG = window.GAME_CONFIG || {};
  const REWARD = CFG.finalReward || {};

  // ==================== DOM ====================
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudEl = document.getElementById("hud");
  const hudStageEl = document.getElementById("hud-stage");
  const hudHpFill = document.getElementById("hud-hp-fill");
  const hudHpText = document.getElementById("hud-hp-text");
  const hudShieldFill = document.getElementById("hud-shield-fill");
  const hudShieldText = document.getElementById("hud-shield-text");
  const hudScoreEl = document.getElementById("hud-score");
  const hudWeaponLvEl = document.getElementById("hud-weapon-level");
  const hudOverdriveEl = document.getElementById("hud-overdrive-badge");
  const waveProgressFill = document.getElementById("wave-progress-fill");

  const bossHudEl = document.getElementById("boss-hud");
  const bossPortraitEl = document.getElementById("boss-portrait");
  const bossNameEl = document.getElementById("boss-name");
  const bossHpPctEl = document.getElementById("boss-hp-pct");
  const bossHpFill = document.getElementById("boss-hp-fill");

  const bombBtn = document.getElementById("btn-bomb");
  const hudBombsEl = document.getElementById("hud-bombs");
  const muteBtn = document.getElementById("btn-mute");
  const muteIcon = document.getElementById("mute-icon");
  const pauseBtn = document.getElementById("btn-pause");

  const bannerEl = document.getElementById("banner-overlay");
  const bannerKicker = document.getElementById("banner-kicker");
  const bannerTitle = document.getElementById("banner-title");
  const bannerSub = document.getElementById("banner-sub");

  const menuScreen = document.getElementById("menu-screen");
  const pauseScreen = document.getElementById("pause-screen");
  const gameoverScreen = document.getElementById("gameover-screen");
  const victoryScreen = document.getElementById("victory-screen");

  const goStageEl = document.getElementById("go-stage");
  const goScoreEl = document.getElementById("go-score");

  // Final screen DOM
  const finalBadgeEl = document.getElementById("final-badge");
  const finalTitleEl = document.getElementById("final-title");
  const finalScoreEl = document.getElementById("final-score");
  const finalPhotoEl = document.getElementById("final-photo");
  const finalPhotoFallback = document.getElementById("final-photo-fallback");
  const finalAudioEl = document.getElementById("final-audio");
  const finalAudioBtn = document.getElementById("btn-final-audio");
  const audioBtnIcon = document.getElementById("audio-btn-icon");
  const audioBtnLabel = document.getElementById("audio-btn-label");
  const finalAudioBar = document.getElementById("final-audio-bar");
  const finalAudioFill = document.getElementById("final-audio-fill");
  const finalAudioFallback = document.getElementById("final-audio-fallback");
  const finalMessageEl = document.getElementById("final-message");
  const finalSignatureEl = document.getElementById("final-signature");

  // Apply config texts
  if (CFG.gameTitle) document.title = `${CFG.gameTitle} — ${CFG.gameSubtitle || "Operação Ômega"}`;
  const oldMenuTitle = document.getElementById("menu-title");
  const oldMenuSub = document.getElementById("menu-subtitle");
  if (oldMenuTitle && CFG.gameTitle) oldMenuTitle.textContent = CFG.gameTitle;
  if (oldMenuSub && CFG.gameSubtitle) oldMenuSub.textContent = CFG.gameSubtitle;
  finalBadgeEl.textContent = REWARD.badge || "MISSÃO CUMPRIDA";
  finalTitleEl.textContent = REWARD.title || "Você venceu!";
  finalMessageEl.textContent = REWARD.message || "";
  finalSignatureEl.textContent = REWARD.signature || "";
  finalPhotoEl.alt = REWARD.photoAlt || "Foto especial";
  audioBtnLabel.textContent = REWARD.audioLabel || "Ouvir mensagem de áudio";

  let audioAvailable = false;
  function initFinalMedia() {
    if (REWARD.photoPath) {
      finalPhotoEl.classList.remove("hidden");
      finalPhotoFallback.classList.add("hidden");
      finalPhotoEl.onerror = () => {
        finalPhotoEl.classList.add("hidden");
        finalPhotoFallback.classList.remove("hidden");
      };
      finalPhotoEl.onload = () => {
        finalPhotoEl.classList.remove("hidden");
        finalPhotoFallback.classList.add("hidden");
      };
      finalPhotoEl.src = REWARD.photoPath;
    } else {
      finalPhotoEl.classList.add("hidden");
      finalPhotoFallback.classList.remove("hidden");
    }

    if (REWARD.audioPath) {
      finalAudioEl.src = REWARD.audioPath;
      finalAudioEl.oncanplay = () => {
        audioAvailable = true;
        finalAudioFallback.classList.add("hidden");
      };
      finalAudioEl.onerror = () => {
        audioAvailable = false;
        finalAudioFallback.classList.remove("hidden");
        finalAudioBar.classList.add("hidden");
      };
      finalAudioEl.ontimeupdate = () => {
        if (finalAudioEl.duration > 0) {
          finalAudioBar.classList.remove("hidden");
          finalAudioFill.style.width = `${(finalAudioEl.currentTime / finalAudioEl.duration) * 100}%`;
        }
      };
      finalAudioEl.onended = () => {
        audioBtnIcon.textContent = "▶";
        audioBtnLabel.textContent = REWARD.audioLabel || "Ouvir mensagem de áudio";
      };
    } else {
      finalAudioFallback.classList.remove("hidden");
    }
  }
  initFinalMedia();

  finalAudioBtn.addEventListener("click", () => {
    if (!REWARD.audioPath) return;
    if (finalAudioEl.paused) {
      finalAudioEl.play().then(() => {
        audioBtnIcon.textContent = "⏸";
        audioBtnLabel.textContent = "Pausar áudio";
        finalAudioBar.classList.remove("hidden");
        finalAudioFallback.classList.add("hidden");
      }).catch(() => {
        finalAudioFallback.classList.remove("hidden");
      });
    } else {
      finalAudioEl.pause();
      audioBtnIcon.textContent = "▶";
      audioBtnLabel.textContent = REWARD.audioLabel || "Ouvir mensagem de áudio";
    }
  });

  // ==================== CANVAS SIZING ====================
  let W = 390;
  let H = 720;
  let DPR = 1;

  function resize() {
    const rect = canvas.parentElement.getBoundingClientRect();
    W = Math.max(300, Math.floor(rect.width));
    H = Math.max(460, Math.floor(rect.height));
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (player) {
      player.x = clamp(player.x, 26, W - 26);
      player.y = clamp(player.y, 70, H - 36);
    }
  }
  window.addEventListener("resize", resize);

  // ==================== SPRITE LOADER ====================
  let selectedShip = "blue"; // blue | red | gold
  const SPRITES = {
    player: { blue: [], red: [], gold: [] },
    enemy: [],
    enemyDmg: [],
    enemyCyber: [],
    boss: [],
    bossIcon: [],
    bg: [],
  };

  function loadImg(src) {
    const img = new Image();
    img.src = src;
    return img;
  }

  for (const color of ["blue", "red", "gold"]) {
    for (let lv = 1; lv <= 5; lv++) {
      SPRITES.player[color][lv] = loadImg(`assets/sprites/player_${color}_${lv}.png`);
    }
  }
  for (let i = 0; i < 6; i++) {
    SPRITES.enemy[i] = loadImg(`assets/sprites/enemy_${i}.png`);
    SPRITES.enemyDmg[i] = loadImg(`assets/sprites/enemy_${i}_dmg.png`);
  }
  for (let i = 0; i < 5; i++) {
    SPRITES.enemyCyber[i] = loadImg(`assets/sprites/enemy_cyber_${i}.png`);
  }
  for (let i = 1; i <= 3; i++) {
    SPRITES.boss[i] = loadImg(`assets/sprites/boss_ship_${i}.png`);
    SPRITES.bossIcon[i] = `assets/sprites/boss_icon_${i}.png`;
  }
  SPRITES.boss[4] = loadImg("assets/sprites/boss_ship_omega.png");
  SPRITES.bossIcon[4] = "assets/sprites/boss_icon_omega.png";
  SPRITES.boss[5] = loadImg("assets/sprites/boss_ship_scorpion.png");
  SPRITES.bossIcon[5] = "assets/sprites/boss_icon_scorpion.png";
  for (let i = 1; i <= 5; i++) {
    SPRITES.bg[i] = loadImg(`assets/bg/stage_${i}.jpg`);
  }

  function drawSpriteCentered(img, targetMaxDim, yOffset = 0) {
    if (!img || !img.complete || img.naturalWidth === 0) return false;
    const nw = img.naturalWidth;
    const nh = img.naturalHeight;
    const scale = targetMaxDim / Math.max(nw, nh);
    const dw = nw * scale;
    const dh = nh * scale;
    ctx.drawImage(img, -dw / 2, -dh / 2 + yOffset, dw, dh);
    return true;
  }

  // ==================== HELPERS ====================
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const rand = (min, max) => min + Math.random() * (max - min);
  const distSq = (ax, ay, bx, by) => (ax - bx) ** 2 + (ay - by) ** 2;

  // ==================== PRE-RENDERED PROJECTILE SPRITE CACHE (60 FPS MOBILE) ====================
  // Todos os brilhos e gradientes são pré-renderizados uma única vez em canvas offscreen (2x supersampled),
  // eliminando totalmente ctx.shadowBlur por projétil durante o gameplay.
  const PROJ_SPRITES = {};

  function bakeSprite(w, h, drawFn) {
    const scale = 2;
    const c = document.createElement("canvas");
    c.width = Math.ceil(w * scale);
    c.height = Math.ceil(h * scale);
    const g = c.getContext("2d");
    g.scale(scale, scale);
    g.translate(w * 0.5, h * 0.5);
    drawFn(g, w, h);
    return { canvas: c, w, h };
  }

  function buildProjectileSprites() {
    // Helper: lança aerodinâmica de plasma (apontada para cima -Y)
    function makeLance(auraRgba, midColor, edgeColor) {
      return bakeSprite(24, 48, (g) => {
        // Aura neon radial/elíptica
        g.save();
        g.scale(0.52, 1.0);
        const aura = g.createRadialGradient(0, 0, 1, 0, 0, 22);
        aura.addColorStop(0, auraRgba);
        aura.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = aura;
        g.beginPath();
        g.arc(0, 0, 22, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Corpo de lança/agulha alongada (ponta fina na frente, cauda afilada atrás)
        const bodyG = g.createLinearGradient(0, -21, 0, 21);
        bodyG.addColorStop(0, "#ffffff");
        bodyG.addColorStop(0.28, midColor);
        bodyG.addColorStop(0.75, edgeColor);
        bodyG.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = bodyG;
        g.beginPath();
        g.moveTo(0, -21);
        g.quadraticCurveTo(4.6, -7, 3.2, 4);
        g.lineTo(0, 21);
        g.lineTo(-3.2, 4);
        g.quadraticCurveTo(-4.6, -7, 0, -21);
        g.closePath();
        g.fill();

        // Núcleo branco incandescente
        g.fillStyle = "#ffffff";
        g.beginPath();
        g.moveTo(0, -18.5);
        g.quadraticCurveTo(1.9, -6, 1.3, 3);
        g.lineTo(0, 13);
        g.lineTo(-1.3, 3);
        g.quadraticCurveTo(-1.9, -6, 0, -18.5);
        g.closePath();
        g.fill();
      });
    }

    PROJ_SPRITES.p_lance_cyan = makeLance("rgba(44, 246, 255, 0.58)", "#2cf6ff", "#1e6bff");
    PROJ_SPRITES.p_lance_blue = makeLance("rgba(59, 130, 255, 0.58)", "#5ec8ff", "#245BFF");
    PROJ_SPRITES.p_lance_gold = makeLance("rgba(255, 190, 59, 0.62)", "#ffd15c", "#ff7b00");

    // Nível 2+: Lâmina lateral em formato de chevron / meia-lua dourada/âmbar
    PROJ_SPRITES.p_blade_gold = bakeSprite(34, 28, (g) => {
      const aura = g.createRadialGradient(0, -1, 2, 0, 0, 16);
      aura.addColorStop(0, "rgba(255, 190, 59, 0.62)");
      aura.addColorStop(0.6, "rgba(255, 123, 0, 0.22)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = aura;
      g.beginPath();
      g.arc(0, 0, 16, 0, Math.PI * 2);
      g.fill();

      // Corpo curvo chevron/meia-lua
      const bg = g.createLinearGradient(0, -11, 0, 10);
      bg.addColorStop(0, "#fff3c4");
      bg.addColorStop(0.45, "#ffbe3b");
      bg.addColorStop(1, "#ff6a00");
      g.fillStyle = bg;
      g.beginPath();
      g.moveTo(0, -11);
      g.quadraticCurveTo(11, -7, 14, 7);
      g.quadraticCurveTo(7, -1.5, 0, -3.2);
      g.quadraticCurveTo(-7, -1.5, -14, 7);
      g.quadraticCurveTo(-11, -7, 0, -11);
      g.closePath();
      g.fill();

      // Fio frontal branco quente
      g.strokeStyle = "#ffffff";
      g.lineWidth = 1.8;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(-10.5, 2.8);
      g.quadraticCurveTo(-6, -5.5, 0, -8.6);
      g.quadraticCurveTo(6, -5.5, 10.5, 2.8);
      g.stroke();
    });

    // Nível 3+: Micro-míssil teleguiado (corpo metálico, ogiva luminosa, propulsor laranja)
    PROJ_SPRITES.p_missile = bakeSprite(22, 36, (g) => {
      // Brilho do propulsor traseiro
      const flameG = g.createRadialGradient(0, 10, 1, 0, 11, 9);
      flameG.addColorStop(0, "rgba(255, 255, 220, 0.95)");
      flameG.addColorStop(0.45, "rgba(255, 140, 25, 0.75)");
      flameG.addColorStop(1, "rgba(255, 60, 0, 0)");
      g.fillStyle = flameG;
      g.beginPath();
      g.arc(0, 10.5, 9, 0, Math.PI * 2);
      g.fill();

      // Chama alongada
      g.fillStyle = "#ff9100";
      g.beginPath();
      g.moveTo(-2.6, 6);
      g.lineTo(2.6, 6);
      g.lineTo(0, 16.5);
      g.closePath();
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.moveTo(-1.3, 6);
      g.lineTo(1.3, 6);
      g.lineTo(0, 12);
      g.closePath();
      g.fill();

      // Aletas laterais metálicas
      g.fillStyle = "#ff9b2e";
      g.beginPath();
      g.moveTo(-3, 0);
      g.lineTo(-7, 6.5);
      g.lineTo(-2.8, 5.5);
      g.moveTo(3, 0);
      g.lineTo(7, 6.5);
      g.lineTo(2.8, 5.5);
      g.fill();

      // Fuselagem metálica
      const hull = g.createLinearGradient(-3.5, 0, 3.5, 0);
      hull.addColorStop(0, "#5c7cfa");
      hull.addColorStop(0.5, "#dce8ff");
      hull.addColorStop(1, "#2b3a67");
      g.fillStyle = hull;
      g.beginPath();
      g.moveTo(0, -13);
      g.quadraticCurveTo(3.6, -6, 3.2, 6);
      g.lineTo(-3.2, 6);
      g.quadraticCurveTo(-3.6, -6, 0, -13);
      g.closePath();
      g.fill();

      // Ponta/ogiva luminosa ciano-dourada
      const tipGlow = g.createRadialGradient(0, -11, 0, 0, -11, 6);
      tipGlow.addColorStop(0, "#ffffff");
      tipGlow.addColorStop(0.5, "rgba(44, 246, 255, 0.85)");
      tipGlow.addColorStop(1, "rgba(44, 246, 255, 0)");
      g.fillStyle = tipGlow;
      g.beginPath();
      g.arc(0, -11, 6, 0, Math.PI * 2);
      g.fill();
    });

    // Nível 4/5 (Overdrive Rail-Plasma): cápsula energética imponente envolta por anéis ciano-dourados
    function makeRailPlasma(primary, ringCol, auraCol) {
      return bakeSprite(36, 56, (g) => {
        g.save();
        g.scale(0.62, 1.0);
        const aura = g.createRadialGradient(0, 0, 2, 0, 0, 26);
        aura.addColorStop(0, auraCol);
        aura.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = aura;
        g.beginPath();
        g.arc(0, 0, 26, 0, Math.PI * 2);
        g.fill();
        g.restore();

        // Cápsula principal de plasma
        const cap = g.createLinearGradient(0, -23, 0, 23);
        cap.addColorStop(0, "#ffffff");
        cap.addColorStop(0.2, primary);
        cap.addColorStop(0.8, "#1b5cff");
        cap.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = cap;
        g.beginPath();
        g.moveTo(0, -24);
        g.quadraticCurveTo(6.8, -14, 5.5, 8);
        g.lineTo(0, 24);
        g.lineTo(-5.5, 8);
        g.quadraticCurveTo(-6.8, -14, 0, -24);
        g.closePath();
        g.fill();

        // Pequenos arcos/anéis de energia ciano-dourados envolvendo a cápsula
        g.strokeStyle = ringCol;
        g.lineWidth = 2.0;
        for (const ry of [-8, 1, 9]) {
          const rw = ry === 9 ? 8.5 : 10.5;
          g.beginPath();
          g.ellipse(0, ry, rw, 3.2, 0, -0.15 * Math.PI, 1.15 * Math.PI);
          g.stroke();
        }

        // Núcleo interno branco quente
        g.fillStyle = "#ffffff";
        g.beginPath();
        g.roundRect(-2.4, -20, 4.8, 32, 2.4);
        g.fill();
      });
    }

    PROJ_SPRITES.p_rail_cyan = makeRailPlasma("#2cf6ff", "#ffcf4a", "rgba(44, 246, 255, 0.55)");
    PROJ_SPRITES.p_rail_gold = makeRailPlasma("#ffbe3b", "#46f0ff", "rgba(255, 190, 59, 0.6)");

    // Muzzle Flash (clarão rápido de canhão) & Hit Micro-Flash
    function makeStarFlash(outerRgba, midHex, size) {
      return bakeSprite(size, size, (g) => {
        const r = size * 0.48;
        const rad = g.createRadialGradient(0, 0, 1, 0, 0, r);
        rad.addColorStop(0, "#ffffff");
        rad.addColorStop(0.35, outerRgba);
        rad.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = rad;
        g.beginPath();
        g.arc(0, 0, r, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = midHex;
        g.beginPath();
        g.ellipse(0, 0, r * 0.18, r * 0.92, 0, 0, Math.PI * 2);
        g.ellipse(0, 0, r * 0.72, r * 0.16, 0, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = "#ffffff";
        g.beginPath();
        g.arc(0, 0, r * 0.24, 0, Math.PI * 2);
        g.fill();
      });
    }

    PROJ_SPRITES.muzzle_cyan = makeStarFlash("rgba(44, 246, 255, 0.75)", "#7ef9ff", 30);
    PROJ_SPRITES.muzzle_gold = makeStarFlash("rgba(255, 190, 59, 0.8)", "#ffe184", 32);
    PROJ_SPRITES.hit_flash = makeStarFlash("rgba(255, 220, 150, 0.85)", "#ffffff", 28);

    // ===== TIROS INIMIGOS & BOSSES (Contraste rígido: Vermelho, Carmesim, Magenta, Laranja) =====

    // 1) Inimigos comuns: Dardo/gota afiada apontada para frente (-Y local), núcleo amarelo-branco e borda carmesim
    PROJ_SPRITES.e_dart_red = bakeSprite(20, 34, (g) => {
      const aura = g.createRadialGradient(0, -2, 1, 0, 0, 13);
      aura.addColorStop(0, "rgba(255, 34, 75, 0.65)");
      aura.addColorStop(1, "rgba(217, 4, 41, 0)");
      g.fillStyle = aura;
      g.beginPath();
      g.arc(0, 0, 13, 0, Math.PI * 2);
      g.fill();

      const dg = g.createLinearGradient(0, -13, 0, 13);
      dg.addColorStop(0, "#ff1e42");
      dg.addColorStop(0.65, "#d90429");
      dg.addColorStop(1, "rgba(180, 0, 30, 0)");
      g.fillStyle = dg;
      g.beginPath();
      g.moveTo(0, -13.5);
      g.quadraticCurveTo(5.8, -3, 3.6, 5);
      g.lineTo(0, 13.5);
      g.lineTo(-3.6, 5);
      g.quadraticCurveTo(-5.8, -3, 0, -13.5);
      g.closePath();
      g.fill();

      // Núcleo quente amarelo-branco
      g.fillStyle = "#fff3b0";
      g.beginPath();
      g.moveTo(0, -10.5);
      g.quadraticCurveTo(2.7, -3, 1.6, 3);
      g.lineTo(0, 7.5);
      g.lineTo(-1.6, 3);
      g.quadraticCurveTo(-2.7, -3, 0, -10.5);
      g.closePath();
      g.fill();
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.ellipse(0, -4.5, 1.4, 3.6, 0, 0, Math.PI * 2);
      g.fill();
    });

    // 2) Inimigos médios / elite: Cristal rotativo (losango/estrela magenta/roxo neon)
    PROJ_SPRITES.e_crystal_magenta = bakeSprite(28, 28, (g) => {
      const aura = g.createRadialGradient(0, 0, 1, 0, 0, 13.5);
      aura.addColorStop(0, "rgba(255, 46, 166, 0.7)");
      aura.addColorStop(0.6, "rgba(162, 28, 255, 0.28)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = aura;
      g.beginPath();
      g.arc(0, 0, 13.5, 0, Math.PI * 2);
      g.fill();

      // Estrela/losango de 4 pontas + 4 sub-pontas
      g.fillStyle = "#b5179e";
      g.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI / 4) * i;
        const rad = i % 2 === 0 ? 11.2 : 4.5;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();

      g.strokeStyle = "#ff5cc8";
      g.lineWidth = 1.4;
      g.stroke();

      // Núcleo branco-rosado quente
      g.fillStyle = "#ffffff";
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (Math.PI / 2) * i;
        const px = Math.cos(a) * 5.2;
        const py = Math.sin(a) * 5.2;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
    });

    // 3) Boss Ataque 1: Orbe de Plasma Carregado (núcleo pulsante + anel externo giratório carmesim)
    PROJ_SPRITES.b_orb_core = bakeSprite(34, 34, (g) => {
      const aura = g.createRadialGradient(0, 0, 2, 0, 0, 16);
      aura.addColorStop(0, "#ffffff");
      aura.addColorStop(0.24, "#fff0b8");
      aura.addColorStop(0.5, "#ff1e42");
      aura.addColorStop(0.8, "rgba(217, 4, 41, 0.35)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = aura;
      g.beginPath();
      g.arc(0, 0, 16, 0, Math.PI * 2);
      g.fill();
    });

    PROJ_SPRITES.b_orb_ring = bakeSprite(36, 36, (g) => {
      g.strokeStyle = "#ff3b5c";
      g.lineWidth = 2.2;
      g.lineCap = "round";
      for (let k = 0; k < 3; k++) {
        const start = (Math.PI * 2 * k) / 3;
        g.beginPath();
        g.arc(0, 0, 11.2, start, start + Math.PI * 0.44);
        g.stroke();

        const nx = Math.cos(start) * 11.2;
        const ny = Math.sin(start) * 11.2;
        g.fillStyle = "#ffbe3b";
        g.beginPath();
        g.arc(nx, ny, 2.0, 0, Math.PI * 2);
        g.fill();
      }
    });

    // 4) Boss Ataque 2: Ondas / Lâminas em Arco (foice de energia laranja/vermelha)
    PROJ_SPRITES.b_scythe_orange = bakeSprite(38, 30, (g) => {
      const aura = g.createRadialGradient(0, -2, 2, 0, 0, 17);
      aura.addColorStop(0, "rgba(255, 115, 20, 0.65)");
      aura.addColorStop(0.65, "rgba(217, 4, 41, 0.25)");
      aura.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = aura;
      g.beginPath();
      g.arc(0, 0, 17, 0, Math.PI * 2);
      g.fill();

      const sg = g.createLinearGradient(0, -12, 0, 11);
      sg.addColorStop(0, "#ffe8a3");
      sg.addColorStop(0.4, "#ff6d00");
      sg.addColorStop(1, "#d90429");
      g.fillStyle = sg;
      g.beginPath();
      g.moveTo(0, -12);
      g.quadraticCurveTo(15, -10, 16.5, 9);
      g.quadraticCurveTo(9, -2.5, 0, -4.2);
      g.quadraticCurveTo(-9, -2.5, -16.5, 9);
      g.quadraticCurveTo(-15, -10, 0, -12);
      g.closePath();
      g.fill();

      g.strokeStyle = "#ffffff";
      g.lineWidth = 2.0;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(-12.5, 3.8);
      g.quadraticCurveTo(-7, -7, 0, -9.6);
      g.quadraticCurveTo(7, -7, 12.5, 3.8);
      g.stroke();
    });
  }
  buildProjectileSprites();

  // ==================== STAGE DEFINITIONS (5 FASES) ====================
  const STAGES = [
    {
      num: 1,
      name: "SETOR ÓRBITA",
      bgIdx: 1,
      bgTint: "rgba(18, 8, 42, 0.32)",
      nebulaA: "rgba(44, 246, 255, 0.12)",
      nebulaB: "rgba(155, 92, 255, 0.12)",
      gridColor: "rgba(44, 246, 255, 0.08)",
      waves: [
        { type: "line", enemy: "drone", count: 5, gap: 0.25 },
        { type: "vee", enemy: "drone", count: 5, gap: 0.22 },
        { type: "pair", enemy: "shooter", count: 3, gap: 0.58 },
        { type: "line", enemy: "fighter", count: 5, gap: 0.22 },
        { type: "swarm", enemy: "drone", count: 6, gap: 0.28 },
        { type: "pair", enemy: "shooter", count: 4, gap: 0.52 },
        { type: "vee", enemy: "fighter", count: 6, gap: 0.2 },
      ],
      boss: {
        name: "CORSÁRIO DE FERRO",
        spriteIdx: 1,
        iconIdx: 1,
        filter: "",
        spriteSize: 168,
        hp: 10500,
        color: "#ff9b3b",
        accent: "#ff3f6c",
        style: 1,
        radius: 52,
      },
    },
    {
      num: 2,
      name: "NEBULOSA CIANO",
      bgIdx: 2,
      bgTint: "rgba(8, 22, 24, 0.28)",
      nebulaA: "rgba(78, 255, 145, 0.11)",
      nebulaB: "rgba(44, 246, 255, 0.12)",
      gridColor: "rgba(78, 255, 145, 0.08)",
      waves: [
        { type: "vee", enemy: "fighter", count: 5, gap: 0.2 },
        { type: "pair", enemy: "shooter", count: 4, gap: 0.55 },
        { type: "swarm", enemy: "kamikaze", count: 5, gap: 0.35 },
        { type: "mixed", enemy: "tank", count: 2, gap: 0.8 },
        { type: "line", enemy: "fighter", count: 6, gap: 0.18 },
        { type: "pair", enemy: "shooter", count: 5, gap: 0.48 },
        { type: "swarm", enemy: "kamikaze", count: 6, gap: 0.3 },
        { type: "mixed", enemy: "tank", count: 3, gap: 0.72 },
      ],
      boss: {
        name: "RAINHA XENO",
        spriteIdx: 2,
        iconIdx: 2,
        filter: "",
        spriteSize: 158,
        hp: 22000,
        color: "#4eff91",
        accent: "#ffbe3b",
        style: 2,
        radius: 52,
      },
    },
    {
      num: 3,
      name: "SOL DOURADO",
      bgIdx: 3,
      bgTint: "rgba(18, 12, 8, 0.3)",
      nebulaA: "rgba(255, 190, 59, 0.1)",
      nebulaB: "rgba(78, 255, 145, 0.1)",
      gridColor: "rgba(255, 190, 59, 0.08)",
      waves: [
        { type: "line", enemy: "fighter", count: 6, gap: 0.2 },
        { type: "mixed", enemy: "tank", count: 3, gap: 0.7 },
        { type: "swarm", enemy: "kamikaze", count: 6, gap: 0.3 },
        { type: "pair", enemy: "shooter", count: 5, gap: 0.48 },
        { type: "vee", enemy: "fighter", count: 7, gap: 0.16 },
        { type: "mixed", enemy: "tank", count: 3, gap: 0.65 },
        { type: "swarm", enemy: "kamikaze", count: 7, gap: 0.26 },
        { type: "pair", enemy: "shooter", count: 6, gap: 0.44 },
        { type: "mixed", enemy: "tank", count: 3, gap: 0.6 },
      ],
      boss: {
        name: "SENTINELA AZUL",
        spriteIdx: 3,
        iconIdx: 3,
        filter: "",
        spriteSize: 180,
        hp: 26000,
        color: "#2cf6ff",
        accent: "#ff3f6c",
        style: 3,
        radius: 54,
      },
    },
    {
      num: 4,
      name: "GIGANTE ESPECTRAL",
      bgIdx: 4,
      bgTint: "rgba(20, 8, 30, 0.3)",
      nebulaA: "rgba(255, 46, 166, 0.13)",
      nebulaB: "rgba(155, 92, 255, 0.13)",
      gridColor: "rgba(255, 46, 166, 0.08)",
      waves: [
        { type: "vee", enemy: "fighter", count: 7, gap: 0.18 },
        { type: "mixed", enemy: "tank", count: 3, gap: 0.62 },
        { type: "swarm", enemy: "kamikaze", count: 7, gap: 0.28 },
        { type: "pair", enemy: "shooter", count: 6, gap: 0.42 },
        { type: "mixed", enemy: "tank", count: 4, gap: 0.55 },
        { type: "line", enemy: "fighter", count: 7, gap: 0.16 },
        { type: "swarm", enemy: "kamikaze", count: 8, gap: 0.24 },
        { type: "mixed", enemy: "tank", count: 4, gap: 0.52 },
        { type: "pair", enemy: "shooter", count: 7, gap: 0.38 },
        { type: "vee", enemy: "fighter", count: 8, gap: 0.15 },
      ],
      boss: {
        name: "ESCORPIÃO SOLAR",
        spriteIdx: 5,
        iconIdx: 5,
        filter: "",
        spriteSize: 192,
        hp: 40000,
        color: "#ffbe3b",
        accent: "#ff6c2b",
        style: 4,
        radius: 58,
      },
    },
    {
      num: 5,
      name: "NÚCLEO ÔMEGA",
      bgIdx: 5,
      bgTint: "rgba(18, 4, 16, 0.22)",
      nebulaA: "rgba(255, 63, 108, 0.14)",
      nebulaB: "rgba(255, 190, 59, 0.10)",
      gridColor: "rgba(255, 63, 108, 0.08)",
      waves: [
        { type: "swarm", enemy: "kamikaze", count: 7, gap: 0.26 },
        { type: "mixed", enemy: "tank", count: 4, gap: 0.58 },
        { type: "pair", enemy: "shooter", count: 6, gap: 0.4 },
        { type: "vee", enemy: "fighter", count: 7, gap: 0.15 },
        { type: "mixed", enemy: "tank", count: 4, gap: 0.5 },
        { type: "swarm", enemy: "kamikaze", count: 8, gap: 0.22 },
        { type: "pair", enemy: "shooter", count: 7, gap: 0.36 },
        { type: "mixed", enemy: "tank", count: 5, gap: 0.48 },
        { type: "vee", enemy: "fighter", count: 8, gap: 0.14 },
        { type: "mixed", enemy: "tank", count: 5, gap: 0.44 },
      ],
      boss: {
        name: "IMPERADOR ÔMEGA",
        spriteIdx: 4,
        iconIdx: 4,
        filter: "",
        spriteSize: 238,
        hp: 62000,
        color: "#2cf6ff",
        accent: "#ff3f6c",
        style: 5,
        radius: 66,
      },
    },
  ];

  // ==================== GAME STATE ====================
  let state = "menu"; // menu | playing | paused | gameover | victory
  let stageIdx = 0;
  let score = 0;
  let stageStartScore = 0;
  let stageStartWeapon = 1;
  let time = 0;
  let gridScroll = 0;
  let shake = 0;
  let flashAlpha = 0;
  let flashColor = "#2cf6ff";
  let bannerTimer = 0;

  let stars = [];
  let player = null;
  let pBullets = [];
  let eBullets = [];
  let muzzleFlashes = [];
  let hitFlashes = [];
  let enemies = [];
  let boss = null;
  let powerups = [];
  let particles = [];
  let floatTexts = [];

  // Wave spawner state
  let waveIdx = 0;
  let spawnQueue = [];
  let spawnTimer = 0;
  let betweenWaveTimer = 0;
  let bossSpawned = false;
  let bossWarningTimer = 0;
  let bossDropTimer = 7.5;
  let stageClearTimer = 0;
  let stageClearWarpTriggered = false;
  let stageEntryTimer = 0;
  let starWarp = 0;
  let transitionFade = 0;

  function isStageTransitioning() {
    return stageClearTimer > 0 || stageEntryTimer > 0;
  }

  function isPlayerControlLocked() {
    return (stageClearTimer > 0 && stageClearTimer <= 1.5) || stageEntryTimer > 0;
  }

  // Input state
  const keys = {};
  let pointerActive = false;
  let pointerId = null;
  let lastPX = 0;
  let lastPY = 0;

  // ==================== INIT STARS ====================
  function initStars() {
    stars = [];
    for (let i = 0; i < 85; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        size: rand(0.8, 2.5),
        speed: rand(22, 135),
        alpha: rand(0.3, 0.95),
        hue: Math.random() < 0.2 ? "#2cf6ff" : Math.random() < 0.35 ? "#ff9dd6" : "#ffffff",
      });
    }
  }

  function createPlayer(weaponLv = 1) {
    return {
      x: W * 0.5,
      y: H * 0.82,
      radius: 15,
      hp: 100,
      maxHp: 100,
      shield: 1,
      maxShield: 3,
      weaponLv: weaponLv,
      bombs: 2,
      fireCd: 0,
      missileCd: 0,
      overdrive: 0,
      invuln: 1.1,
      tilt: 0,
    };
  }

  function showBanner(kicker, title, sub, duration = 2.0) {
    bannerKicker.textContent = kicker;
    bannerTitle.textContent = title;
    bannerSub.textContent = sub;
    bannerEl.classList.remove("hidden");
    bannerTimer = duration;
  }

  function addFloatText(x, y, text, color = "#fff") {
    floatTexts.push({ x, y, text, color, life: 0.9, maxLife: 0.9, vy: -46 });
  }

  function burstParticles(x, y, color, count = 12, speed = 150, size = 3) {
    for (let i = 0; i < count; i++) {
      const ang = rand(0, Math.PI * 2);
      const sp = rand(speed * 0.25, speed);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        size: rand(size * 0.5, size * 1.4),
        color,
        life: rand(0.25, 0.65),
        maxLife: 0.65,
      });
    }
  }

  function updateHUD() {
    if (!player) return;
    const st = STAGES[stageIdx];
    hudStageEl.textContent = `${st.num}/${STAGES.length}`;
    hudHpFill.style.width = `${clamp((player.hp / player.maxHp) * 100, 0, 100)}%`;
    hudHpText.textContent = `${Math.ceil(player.hp)}`;
    hudShieldFill.style.width = `${(player.shield / player.maxShield) * 100}%`;
    hudShieldText.textContent = `${player.shield}/${player.maxShield}`;
    hudScoreEl.textContent = score.toLocaleString("pt-BR");
    hudWeaponLvEl.textContent = `ARMA LV.${player.weaponLv}`;
    hudOverdriveEl.classList.toggle("hidden", player.overdrive <= 0);
    hudBombsEl.textContent = `${player.bombs}`;
    bombBtn.classList.toggle("empty", player.bombs <= 0);

    const totalWaves = st.waves.length;
    const progress = bossSpawned ? 100 : clamp(((waveIdx + (spawnQueue.length === 0 ? 0.5 : 0)) / totalWaves) * 100, 0, 100);
    waveProgressFill.style.width = `${progress}%`;

    if (boss && boss.alive) {
      bossHudEl.classList.remove("hidden");
      bossNameEl.textContent = boss.name;
      const iconUrl = SPRITES.bossIcon[boss.iconIdx];
      if (iconUrl && bossPortraitEl.getAttribute("src") !== iconUrl) {
        bossPortraitEl.src = iconUrl;
      }
      const pct = clamp((boss.hp / boss.maxHp) * 100, 0, 100);
      bossHpFill.style.width = `${pct}%`;
      bossHpPctEl.textContent = `${Math.ceil(pct)}%`;
    } else {
      bossHudEl.classList.add("hidden");
    }
  }

  // ==================== STAGE FLOW ====================
  function startNewGame() {
    window.sfx.unlock();
    stopAllMusic();
    stageIdx = 0;
    score = 0;
    player = createPlayer(1);
    startStage(0);
    menuScreen.classList.remove("launching");
    menuScreen.classList.add("hidden");
    gameoverScreen.classList.add("hidden");
    victoryScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    hudEl.classList.remove("hidden");
    bombBtn.classList.remove("hidden");
    state = "playing";
    stopFinalAudio();
  }

  function retryCurrentStage() {
    window.sfx.unlock();
    score = stageStartScore;
    player = createPlayer(stageStartWeapon);
    startStage(stageIdx);
    gameoverScreen.classList.add("hidden");
    pauseScreen.classList.add("hidden");
    hudEl.classList.remove("hidden");
    bombBtn.classList.remove("hidden");
    state = "playing";
  }

  function startStage(idx) {
    stageIdx = idx;
    stageStartScore = score;
    stageStartWeapon = player ? player.weaponLv : 1;

    pBullets = [];
    eBullets = [];
    muzzleFlashes = [];
    hitFlashes = [];
    enemies = [];
    boss = null;
    powerups = [];
    spawnQueue = [];
    waveIdx = 0;
    spawnTimer = 0.6;
    betweenWaveTimer = 0;
    bossSpawned = false;
    bossWarningTimer = 0;
    bossDropTimer = 7.0;
    stageClearTimer = 0;
    stageClearWarpTriggered = false;
    stageEntryTimer = idx > 0 ? 0.95 : 0.65;
    starWarp = idx > 0 ? 1.0 : 0.35;
    transitionFade = idx > 0 ? 1.0 : 0;

    if (player) {
      player.hp = Math.min(player.maxHp, player.hp + 30);
      player.shield = Math.max(player.shield, 1);
      player.bombs = Math.max(player.bombs, 2);
      player.invuln = 1.4;
      player.fireCd = 0.2;
      player.missileCd = 0.4;
      player.tilt = 0;
      player.x = W * 0.5;
      player.y = H + 48;
    }

    const st = STAGES[idx];
    showBanner(`FASE ${st.num} DE ${STAGES.length}`, st.name, `Chefão: ${st.boss.name}`, 2.1);
    playTrack(`stage${idx + 1}`, false);
    queueWave(0);
    updateHUD();
  }

  const ENTRY_STYLES = ["wormhole", "lightspeed", "hypervelocity", "quantum"];
  let lastWaveEntryStyle = "";

  function pickWaveEntryStyle(waveType) {
    const pool = ENTRY_STYLES.filter((s) => s !== lastWaveEntryStyle);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || "wormhole";
    lastWaveEntryStyle = chosen;
    if ((waveType === "swarm" || waveType === "mixed") && Math.random() < 0.35) {
      return "mixed";
    }
    return chosen;
  }

  function queueWave(idx) {
    const st = STAGES[stageIdx];
    const wave = st.waves[idx];
    if (!wave) return;
    spawnQueue = [];
    const margin = 42;
    const usableW = W - margin * 2;
    const mult = 1 + stageIdx * 0.22;
    const waveStyle = pickWaveEntryStyle(wave.type);
    const resolveStyle = () => (waveStyle === "mixed"
      ? ENTRY_STYLES[Math.floor(Math.random() * ENTRY_STYLES.length)]
      : waveStyle);

    if (wave.type === "line") {
      for (let i = 0; i < wave.count; i++) {
        const x = margin + (usableW / Math.max(1, wave.count - 1)) * i;
        spawnQueue.push({ delay: i * wave.gap, x, y: -34, enemy: wave.enemy, mult, drift: (i % 2 === 0 ? 1 : -1) * 28, entryStyle: resolveStyle() });
      }
    } else if (wave.type === "vee") {
      const mid = Math.floor(wave.count / 2);
      for (let i = 0; i < wave.count; i++) {
        const x = margin + (usableW / Math.max(1, wave.count - 1)) * i;
        const off = Math.abs(i - mid);
        spawnQueue.push({ delay: off * wave.gap, x, y: -34 - off * 22, enemy: wave.enemy, mult, drift: 0, entryStyle: resolveStyle() });
      }
    } else if (wave.type === "pair") {
      for (let i = 0; i < wave.count; i++) {
        const x = i % 2 === 0 ? rand(margin, W * 0.42) : rand(W * 0.58, W - margin);
        spawnQueue.push({ delay: i * wave.gap, x, y: -36, enemy: wave.enemy, mult, drift: 0, entryStyle: resolveStyle() });
      }
    } else if (wave.type === "swarm") {
      for (let i = 0; i < wave.count; i++) {
        spawnQueue.push({ delay: i * wave.gap, x: rand(margin, W - margin), y: -32, enemy: wave.enemy, mult, drift: 0, entryStyle: resolveStyle() });
      }
    } else if (wave.type === "mixed") {
      for (let i = 0; i < wave.count; i++) {
        const x = margin + (usableW / Math.max(1, wave.count + 1)) * (i + 1);
        const sLead = resolveStyle();
        spawnQueue.push({ delay: i * wave.gap, x, y: -48, enemy: wave.enemy, mult, drift: 0, entryStyle: sLead });
        spawnQueue.push({ delay: i * wave.gap + 0.25, x: clamp(x - 44, margin, W - margin), y: -32, enemy: "fighter", mult, drift: 22, entryStyle: sLead });
        spawnQueue.push({ delay: i * wave.gap + 0.25, x: clamp(x + 44, margin, W - margin), y: -32, enemy: "fighter", mult, drift: -22, entryStyle: sLead });
      }
    }
    spawnQueue.sort((a, b) => a.delay - b.delay);
  }

  function spawnEnemy(def) {
    const patterns = {
      drone: ["sine", "swoop", "orbit"],
      fighter: ["swoop", "strafe", "dash"],
      shooter: ["figure8", "strafe", "orbit"],
      kamikaze: ["swoop", "dash"],
      tank: ["figure8", "strafe"],
    };
    const pool = patterns[def.enemy] || ["sine"];
    const movePattern = pool[Math.floor(Math.random() * pool.length)];

    const entryStyle = def.entryStyle || ENTRY_STYLES[Math.floor(Math.random() * ENTRY_STYLES.length)];
    const isPortal = entryStyle === "wormhole" || entryStyle === "quantum";
    const targetY = isPortal
      ? rand(58, def.enemy === "shooter" || def.enemy === "tank" ? 155 : 122)
      : rand(44, 108);
    const startY = isPortal ? targetY : (entryStyle === "hypervelocity" ? -120 : -95);
    const entryDur = entryStyle === "wormhole" ? 0.68
      : entryStyle === "lightspeed" ? 0.52
      : entryStyle === "hypervelocity" ? 0.48
      : 0.62;

    const base = {
      x: def.x,
      y: startY,
      originX: def.x,
      t: 0,
      drift: def.drift || (Math.random() < 0.5 ? 1 : -1) * rand(32, 62),
      dir: Math.random() < 0.5 ? -1 : 1,
      movePattern,
      phase: rand(0, Math.PI * 2),
      type: def.enemy,
      hitFlash: 0,
      entryStyle,
      entryDur,
      entryTimer: entryDur,
      entryStartY: startY,
      entryTargetY: targetY,
    };

    // Distribute classic (orange/gray) + new cyber (metal/red/blue) enemies across the 5 stages
    const useCyber =
      stageIdx >= 4
        ? Math.random() < 0.85
        : stageIdx === 3
          ? Math.random() < 0.65
          : stageIdx === 2
            ? Math.random() < 0.35
            : false;

    if (def.enemy === "drone") {
      const spriteSet = useCyber ? "cyber" : "classic";
      const spriteIdx = useCyber ? (Math.random() < 0.5 ? 1 : 0) : 1;
      enemies.push({ ...base, spriteSet, spriteIdx, spin: useCyber && spriteIdx === 1 ? 2.6 : 0, spriteSize: useCyber ? 46 : 40, r: 17, hp: Math.round(240 * def.mult), maxHp: Math.round(240 * def.mult), speed: 84, color: "#2cf6ff", score: 180, fireCd: rand(1.1, 2.2) });
    } else if (def.enemy === "fighter") {
      const spriteSet = useCyber ? "cyber" : "classic";
      const spriteIdx = useCyber ? 0 : 0;
      enemies.push({ ...base, spriteSet, spriteIdx, spin: 0, spriteSize: useCyber ? 56 : 52, r: 18, hp: Math.round(380 * def.mult), maxHp: Math.round(380 * def.mult), speed: 105, color: "#c678ff", score: 260, fireCd: rand(0.9, 1.8) });
    } else if (def.enemy === "shooter") {
      const spriteSet = useCyber ? "cyber" : "classic";
      const spriteIdx = useCyber ? 2 : 3;
      enemies.push({ ...base, spriteSet, spriteIdx, spin: 0, spriteSize: useCyber ? 66 : 58, r: 21, hp: Math.round(650 * def.mult), maxHp: Math.round(650 * def.mult), speed: 66, stopY: rand(95, 225), color: "#ff2ea6", score: 420, fireCd: rand(0.7, 1.3) });
    } else if (def.enemy === "kamikaze") {
      const spriteSet = useCyber ? "cyber" : "classic";
      const spriteIdx = useCyber ? 3 : 2;
      enemies.push({ ...base, spriteSet, spriteIdx, spin: useCyber ? 3.8 : 0, spriteSize: useCyber ? 50 : 46, r: 17, hp: Math.round(290 * def.mult), maxHp: Math.round(290 * def.mult), speed: 175, color: "#ffbe3b", score: 310, fireCd: 99 });
    } else if (def.enemy === "tank") {
      const spriteSet = useCyber ? "cyber" : "classic";
      const tankVariant = useCyber ? 4 : (Math.random() < 0.5 ? 4 : 5);
      enemies.push({ ...base, spriteSet, spriteIdx: tankVariant, spin: 0, spriteSize: useCyber ? 78 : (tankVariant === 4 ? 70 : 62), r: 27, hp: Math.round(1350 * def.mult), maxHp: Math.round(1350 * def.mult), speed: 44, stopY: rand(92, 180), color: "#ff3f6c", score: 720, fireCd: rand(0.8, 1.4) });
    }
  }

  function spawnBoss() {
    const b = STAGES[stageIdx].boss;
    boss = {
      name: b.name,
      spriteIdx: b.spriteIdx || 1,
      iconIdx: b.iconIdx || 1,
      filter: b.filter || "",
      spriteSize: b.spriteSize || 160,
      hp: b.hp,
      maxHp: b.hp,
      color: b.color,
      accent: b.accent,
      style: b.style,
      radius: b.radius,
      x: W * 0.5,
      y: -110,
      prevX: W * 0.5,
      tilt: 0,
      targetY: 142,
      t: 0,
      fireTimer: 1.0,
      specialTimer: 3.5,
      attackStep: 0,
      chargeGlow: 0,
      spiralAng: 0,
      laserTelegraph: 0,
      laserActive: 0,
      laserX: W * 0.5,
      twinLaser: false,
      hitFlash: 0,
      alive: true,
    };
    bossSpawned = true;
    bossDropTimer = 6.5;
    updateHUD();
  }

  // ==================== POWER-UPS ====================
  function maybeDropPowerup(x, y, force = false, guaranteedType = null) {
    if (!force && Math.random() > 0.24) return;

    let type = guaranteedType;
    if (!type) {
      const r = Math.random();
      if (player.hp < 50 && r < 0.28) type = "heal";
      else if (player.shield === 0 && r < 0.42) type = "shield";
      else if (player.weaponLv < 5 && r < 0.52) type = "weapon";
      else if (r < 0.72) type = "overdrive";
      else if (r < 0.88) type = "shield";
      else type = "bomb";
    }

    const meta = {
      weapon: { label: "ARMA", color: "#ff7b29", inner: "#ffe39f" },
      shield: { label: "ESCUDO", color: "#2cf6ff", inner: "#c2fbff" },
      heal: { label: "REPARO", color: "#3cff88", inner: "#d6ffe6" },
      overdrive: { label: "TURBO", color: "#ffcf2e", inner: "#fff4b8" },
      bomb: { label: "EMP", color: "#ff2ea6", inner: "#ffc2e6" },
    }[type];

    powerups.push({
      x: clamp(x, 30, W - 30),
      y,
      vy: 82,
      type,
      label: meta.label,
      color: meta.color,
      inner: meta.inner,
      r: 18,
      t: 0,
    });
  }

  function applyPowerup(p) {
    window.sfx.powerup();
    burstParticles(p.x, p.y, p.color, 14, 140, 3);
    if (p.type === "weapon") {
      if (player.weaponLv < 5) {
        player.weaponLv++;
        addFloatText(player.x, player.y - 26, `ARMA LV.${player.weaponLv}!`, "#2cf6ff");
      } else {
        score += 500;
        player.overdrive = Math.max(player.overdrive, 5);
        addFloatText(player.x, player.y - 26, "MAX +500!", "#ffbe3b");
      }
    } else if (p.type === "shield") {
      if (player.shield < player.maxShield) {
        player.shield++;
        addFloatText(player.x, player.y - 26, "ESCUDO +1!", "#6c8cff");
      } else {
        score += 300;
        addFloatText(player.x, player.y - 26, "ESCUDO CHEIO!", "#6c8cff");
      }
    } else if (p.type === "heal") {
      player.hp = Math.min(player.maxHp, player.hp + 35);
      addFloatText(player.x, player.y - 26, "+35 HP", "#4eff91");
    } else if (p.type === "overdrive") {
      player.overdrive = 8.0;
      addFloatText(player.x, player.y - 26, "TURBO ATIVADO!", "#ffbe3b");
    } else if (p.type === "bomb") {
      player.bombs = Math.min(5, player.bombs + 1);
      addFloatText(player.x, player.y - 26, "EMP +1!", "#ff2ea6");
    }
    updateHUD();
  }

  // ==================== COMBAT ====================
  function addMuzzleFlash(ox, oy, isGold = false, scale = 1.0) {
    muzzleFlashes.push({
      ox,
      oy,
      isGold,
      scale,
      life: 0.045, // ~2 a 3 frames a 60fps
      maxLife: 0.045,
    });
  }

  function spawnHitSparks(x, y, vx, vy, sparkColor = "#7ef9ff") {
    // Micro flash branco quente no ponto exato do impacto
    hitFlashes.push({ x, y, life: 0.052, maxLife: 0.052, scale: rand(0.85, 1.15) });

    // 4 faíscas direcionais que ricocheteiam no sentido oposto ao impacto
    const backAng = Math.atan2(-vy, -vx);
    const count = 4;
    for (let i = 0; i < count; i++) {
      const ang = backAng + rand(-0.92, 0.92);
      const sp = rand(145, 290);
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        size: rand(1.6, 2.8),
        len: rand(7, 13),
        streak: true,
        color: i === 0 ? "#ffffff" : sparkColor,
        life: rand(0.11, 0.21),
        maxLife: 0.21,
      });
    }
  }

  function firePlayerWeapons() {
    const lv = player.weaponLv;
    const x = player.x;
    const y = player.y - 18;
    const speed = -710;
    const dmg = 13 + lv * 2;
    const overdrive = player.overdrive > 0;
    const lanceSprite = overdrive ? "p_lance_gold" : "p_lance_cyan";
    const sideLance = overdrive ? "p_lance_gold" : "p_lance_blue";

    if (lv === 1) {
      // Nível 1 (Plasma Lance): par aerodinâmico de lanças de plasma ciano neon
      pBullets.push({ x: x - 8, y, vx: 0, vy: speed, dmg, r: 5, color: "#2cf6ff", sprite: lanceSprite, trail: 2 });
      pBullets.push({ x: x + 8, y, vx: 0, vy: speed, dmg, r: 5, color: "#2cf6ff", sprite: lanceSprite, trail: 2 });
      addMuzzleFlash(-8, -20, overdrive, 0.92);
      addMuzzleFlash(8, -20, overdrive, 0.92);
    } else if (lv === 2) {
      // Nível 2 (Twin Plasma + Lâminas Laterais): lanças duplas no centro + chevrons dourados nas asas
      pBullets.push({ x: x - 7, y: y - 4, vx: 0, vy: speed * 1.03, dmg: dmg + 2, r: 5.2, color: "#2cf6ff", sprite: lanceSprite, trail: 2 });
      pBullets.push({ x: x + 7, y: y - 4, vx: 0, vy: speed * 1.03, dmg: dmg + 2, r: 5.2, color: "#2cf6ff", sprite: lanceSprite, trail: 2 });
      pBullets.push({ x: x - 18, y: y + 6, vx: -68, vy: speed * 0.96, dmg: dmg - 1, r: 6, color: "#ffbe3b", sprite: "p_blade_gold", trail: 1, oriented: true });
      pBullets.push({ x: x + 18, y: y + 6, vx: 68, vy: speed * 0.96, dmg: dmg - 1, r: 6, color: "#ffbe3b", sprite: "p_blade_gold", trail: 1, oriented: true });
      addMuzzleFlash(-7, -22, overdrive, 0.95);
      addMuzzleFlash(7, -22, overdrive, 0.95);
      addMuzzleFlash(-18, -10, true, 0.78);
      addMuzzleFlash(18, -10, true, 0.78);
    } else if (lv === 3) {
      // Nível 3 (Heavy Spread + Micro-Mísseis Teleguiados): leque de lanças + lâminas nas asas
      pBullets.push({ x, y: y - 6, vx: 0, vy: speed * 1.05, dmg: dmg + 3, r: 5.5, color: "#2cf6ff", sprite: lanceSprite, trail: 2 });
      pBullets.push({ x: x - 11, y: y - 1, vx: -42, vy: speed, dmg, r: 5, color: "#5ec8ff", sprite: sideLance, trail: 2, oriented: true });
      pBullets.push({ x: x + 11, y: y - 1, vx: 42, vy: speed, dmg, r: 5, color: "#5ec8ff", sprite: sideLance, trail: 2, oriented: true });
      pBullets.push({ x: x - 20, y: y + 7, vx: -105, vy: speed * 0.93, dmg: dmg - 1, r: 6, color: "#ffbe3b", sprite: "p_blade_gold", trail: 1, oriented: true });
      pBullets.push({ x: x + 20, y: y + 7, vx: 105, vy: speed * 0.93, dmg: dmg - 1, r: 6, color: "#ffbe3b", sprite: "p_blade_gold", trail: 1, oriented: true });
      addMuzzleFlash(0, -24, overdrive, 1.05);
      addMuzzleFlash(-16, -12, true, 0.8);
      addMuzzleFlash(16, -12, true, 0.8);
    } else if (lv === 4) {
      // Nível 4 (Overdrive Rail-Plasma): cápsula energética central com anéis ciano-dourados + escolta lateral
      const railSp = overdrive ? "p_rail_gold" : "p_rail_cyan";
      pBullets.push({ x, y: y - 8, vx: 0, vy: speed * 1.08, dmg: dmg + 8, r: 8.5, color: "#2cf6ff", sprite: railSp, trail: 2 });
      pBullets.push({ x: x - 13, y, vx: -34, vy: speed * 1.02, dmg, r: 5, color: "#5ec8ff", sprite: sideLance, trail: 2, oriented: true });
      pBullets.push({ x: x + 13, y, vx: 34, vy: speed * 1.02, dmg, r: 5, color: "#5ec8ff", sprite: sideLance, trail: 2, oriented: true });
      pBullets.push({ x: x - 22, y: y + 7, vx: -118, vy: speed * 0.93, dmg: dmg - 1, r: 6, color: "#ffbe3b", sprite: "p_blade_gold", trail: 1, oriented: true });
      pBullets.push({ x: x + 22, y: y + 7, vx: 118, vy: speed * 0.93, dmg: dmg - 1, r: 6, color: "#ffbe3b", sprite: "p_blade_gold", trail: 1, oriented: true });
      addMuzzleFlash(0, -26, true, 1.18);
      addMuzzleFlash(-15, -15, overdrive, 0.85);
      addMuzzleFlash(15, -15, overdrive, 0.85);
    } else {
      // Nível 5 / Máximo (Supreme Overdrive Rail-Plasma)
      pBullets.push({ x: x - 8, y: y - 8, vx: -10, vy: speed * 1.1, dmg: dmg + 6, r: 8, color: "#ffbe3b", sprite: "p_rail_gold", trail: 2, oriented: true });
      pBullets.push({ x: x + 8, y: y - 8, vx: 10, vy: speed * 1.1, dmg: dmg + 6, r: 8, color: "#2cf6ff", sprite: overdrive ? "p_rail_gold" : "p_rail_cyan", trail: 2, oriented: true });
      pBullets.push({ x: x - 18, y: y + 1, vx: -68, vy: speed * 1.02, dmg: dmg + 1, r: 5, color: "#2cf6ff", sprite: lanceSprite, trail: 2, oriented: true });
      pBullets.push({ x: x + 18, y: y + 1, vx: 68, vy: speed * 1.02, dmg: dmg + 1, r: 5, color: "#2cf6ff", sprite: lanceSprite, trail: 2, oriented: true });
      pBullets.push({ x: x - 25, y: y + 8, vx: -138, vy: speed * 0.93, dmg, r: 6, color: "#ffbe3b", sprite: "p_blade_gold", trail: 1, oriented: true });
      pBullets.push({ x: x + 25, y: y + 8, vx: 138, vy: speed * 0.93, dmg, r: 6, color: "#ffbe3b", sprite: "p_blade_gold", trail: 1, oriented: true });
      addMuzzleFlash(-8, -26, true, 1.15);
      addMuzzleFlash(8, -26, overdrive, 1.15);
      addMuzzleFlash(-22, -11, true, 0.85);
      addMuzzleFlash(22, -11, true, 0.85);
    }

    window.sfx.shoot(lv, overdrive);
  }

  function fireHomingMissile() {
    // Micro-mísseis teleguiados liberados a partir do Nível 3!
    if (player.weaponLv < 3) return;
    const missileDmg = player.weaponLv >= 5 ? 30 : player.weaponLv === 4 ? 24 : 18;
    for (const side of [-1, 1]) {
      pBullets.push({
        x: player.x + side * 19,
        y: player.y + 2,
        vx: side * 115,
        vy: -250,
        dmg: missileDmg,
        r: 5.5,
        color: "#ffbe3b",
        sprite: "p_missile",
        homing: true,
        smokeTimer: 0,
      });
      addMuzzleFlash(side * 19, 2, true, 0.72);
    }
  }

  // kind: "dart" | "crystal" | "orb" | "scythe"
  function shootAimed(x, y, speed, spread = 0, color = "#ff1e42", r = 4.2, kind = "dart") {
    const ang = Math.atan2(player.y - y, player.x - x) + spread;
    eBullets.push({
      x,
      y,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed,
      r,
      color,
      kind,
      rot: rand(0, Math.PI * 2),
      spin: kind === "crystal" ? (Math.random() < 0.5 ? -5.2 : 5.2) : kind === "orb" ? 3.4 : 0,
      t: rand(0, 6),
    });
  }

  function shootRadial(x, y, count, speed, offsetAng = 0, color = "#ff2ea6", r = 4.4, kind = "crystal") {
    for (let i = 0; i < count; i++) {
      const ang = offsetAng + (Math.PI * 2 * i) / count;
      eBullets.push({
        x,
        y,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed,
        r,
        color,
        kind,
        rot: ang,
        spin: kind === "crystal" ? 4.8 : kind === "orb" ? 3.4 : 0,
        t: i * 0.4,
      });
    }
  }

  function triggerBomb() {
    if (state !== "playing" || !player || player.bombs <= 0 || isStageTransitioning()) return;
    player.bombs--;
    window.sfx.bomb();
    shake = 18;
    flashColor = "#2cf6ff";
    flashAlpha = 0.65;

    // Clear enemy bullets into particles
    for (const b of eBullets) {
      burstParticles(b.x, b.y, "#2cf6ff", 2, 70, 2);
    }
    eBullets = [];

    // Damage all enemies
    for (const e of enemies) {
      e.hp -= 180;
      e.hitFlash = 0.2;
      burstParticles(e.x, e.y, e.color, 8, 130, 3);
    }

    // Heavy damage to boss
    if (boss && boss.alive) {
      boss.hp -= 520;
      boss.hitFlash = 0.22;
      burstParticles(boss.x, boss.y, "#ffbe3b", 28, 210, 4);
      addFloatText(boss.x, boss.y, "-520 EMP!", "#ffbe3b");
    }

    updateHUD();
  }

  function damagePlayer(amount) {
    if (!player || player.invuln > 0 || state !== "playing") return;

    if (player.shield > 0) {
      player.shield--;
      player.invuln = 1.1;
      shake = 10;
      flashColor = "#6c8cff";
      flashAlpha = 0.38;
      window.sfx.playerHit(true);
      burstParticles(player.x, player.y, "#6c8cff", 22, 180, 3.5);
      addFloatText(player.x, player.y - 26, "ESCUDO!", "#6c8cff");
      updateHUD();
      return;
    }

    player.hp -= amount;
    player.invuln = 1.25;
    shake = 14;
    flashColor = "#ff3f6c";
    flashAlpha = 0.48;
    window.sfx.playerHit(false);
    burstParticles(player.x, player.y, "#ff3f6c", 20, 170, 3.5);

    if (player.hp <= 0) {
      player.hp = 0;
      state = "gameover";
      stopAllMusic();
      window.sfx.enemyExplode(true);
      burstParticles(player.x, player.y, "#ff2ea6", 45, 250, 4.5);
      goStageEl.textContent = `${stageIdx + 1}/${STAGES.length}`;
      goScoreEl.textContent = score.toLocaleString("pt-BR");
      hudEl.classList.add("hidden");
      bombBtn.classList.add("hidden");
      bannerEl.classList.add("hidden");
      gameoverScreen.classList.remove("hidden");
    }
    updateHUD();
  }

  // ==================== BOSS AI (5 BOSSES ÚNICOS) ====================
  function computeLaserDodge(x, y, radius, scanDist = 140, strength = 1) {
    let steer = 0;
    for (let i = 0; i < pBullets.length; i++) {
      const b = pBullets[i];
      if (b.vy >= 0) continue; // apenas tiros subindo
      const dy = b.y - y;
      if (dy < 8 || dy > scanDist) continue;
      const dx = b.x - x;
      const threatW = radius + 22;
      if (Math.abs(dx) < threatW) {
        const urgency = 1 - dy / scanDist;
        const side = dx >= 0 ? -1 : 1;
        steer += side * urgency * (1 - Math.abs(dx) / threatW);
      }
    }
    return clamp(steer * strength, -1.6, 1.6);
  }

  function updateBoss(dt) {
    if (!boss || !boss.alive) return;
    boss.t += dt;
    if (boss.hitFlash > 0) boss.hitFlash -= dt;

    // Enter arena smoothly
    if (!boss.entered) {
      const enterEase = 1 - Math.exp(-3.0 * dt);
      boss.y += (boss.targetY - boss.y) * enterEase;
      if (Math.abs(boss.y - boss.targetY) < 2) {
        boss.y = boss.targetY;
        boss.entered = true;
      }
      return;
    }

    const hpRatio = boss.hp / boss.maxHp;
    const rage = hpRatio < 0.45 ? 1.22 : 1.0;

    boss.prevX = boss.x;
    const minX = boss.radius + 22;
    const maxX = W - boss.radius - 22;
    const midX = W * 0.5;
    const moveRange = Math.max(48, (maxX - minX) * 0.5);

    // Smooth continuous goal position (ZERO abrupt phase jumps!)
    let goalX = boss.x;
    let goalY = boss.targetY;
    let smoothX = 5.2;
    let smoothY = 4.2;

    if (boss.style === 1) {
      // Corsário de Ferro: pêndulo firme com arco de mergulho suave
      const sweep = Math.sin(boss.t * 0.85 * rage);
      goalX = midX + sweep * moveRange;
      goalY = boss.targetY + Math.pow(Math.max(0, Math.sin(boss.t * 0.45)), 2) * 62;
      smoothX = 4.8;
      smoothY = 3.8;
    } else if (boss.style === 2) {
      // Rainha Xeno: curva de Lissajous / infinito (∞) graciosa
      goalX = midX + Math.sin(boss.t * 1.1 * rage) * moveRange;
      goalY = boss.targetY + Math.sin(boss.t * 2.2 * rage) * 38;
      smoothX = 5.6;
      smoothY = 5.0;
    } else if (boss.style === 3) {
      // Sentinela Azul: patrulha suave entre 3 lanes táticas
      const u = (boss.t * 0.34 * rage) % 3;
      const w0 = Math.max(0, 1 - Math.abs(u - 0.5) * 1.3);
      const w1 = Math.max(0, 1 - Math.abs(u - 1.5) * 1.3);
      const w2 = Math.max(0, 1 - Math.abs(u - 2.5) * 1.3);
      const total = w0 + w1 + w2 || 1;
      goalX = (w0 * (midX - moveRange * 0.88) + w1 * midX + w2 * (midX + moveRange * 0.88)) / total;
      goalY = boss.targetY + Math.sin(boss.t * 1.4) * 20;
      smoothX = 4.4;
      smoothY = 3.6;
    } else if (boss.style === 4) {
      // Escorpião Solar: alterna suavemente entre varredura predadora, bote em arco e órbita elíptica
      const mBlend = 0.5 + 0.5 * Math.sin(boss.t * 0.45);
      const trackX = midX + (player.x - midX) * 0.58 + Math.sin(boss.t * 1.45 * rage) * (moveRange * 0.55);
      const orbitX = midX + Math.cos(boss.t * 1.65 * rage) * moveRange;
      goalX = clamp(trackX * mBlend + orbitX * (1 - mBlend), minX, maxX);
      const diveArc = Math.pow(Math.max(0, Math.sin(boss.t * 0.72 * rage)), 2) * 78;
      goalY = boss.targetY + 10 + diveArc + Math.sin(boss.t * 2.1 * rage) * 26;
      smoothX = 4.6;
      smoothY = 3.8;
    } else {
      // Imperador Ômega: flutuação majestosa, flanqueamento amplo, avanço central e figura-8 tática
      const b1 = 0.5 + 0.5 * Math.sin(boss.t * 0.36);
      const b2 = 0.5 + 0.5 * Math.cos(boss.t * 0.58);
      const wideX = midX + Math.sin(boss.t * 1.25 * rage) * moveRange;
      const fig8X = midX + Math.sin(boss.t * 1.55 * rage) * (moveRange * 0.85);
      const centerX = midX + (player.x - midX) * 0.3 + Math.sin(boss.t * 0.7) * 32;
      goalX = clamp(wideX * b1 * 0.6 + fig8X * (1 - b1) * 0.6 + centerX * 0.4, minX, maxX);
      goalY = boss.targetY + 12 + (1 - b2) * 46 + Math.sin(boss.t * 2.4 * rage) * 22;
      smoothX = 4.2;
      smoothY = 3.4;
    }

    // Smart IA: boss subtly dodges incoming player laser streams!
    const dodge = computeLaserDodge(boss.x, boss.y, boss.radius * 0.85, 190, boss.style === 5 ? 46 : 64);
    boss.dodgeVel = (boss.dodgeVel || 0) + (dodge - (boss.dodgeVel || 0)) * (1 - Math.exp(-5.0 * dt));
    goalX = clamp(goalX + boss.dodgeVel, minX, maxX);

    // Exponential damping = butter-smooth motion at every FPS
    const kx = 1 - Math.exp(-smoothX * dt);
    const ky = 1 - Math.exp(-smoothY * dt);
    boss.x += (goalX - boss.x) * kx;
    boss.y += (goalY - boss.y) * ky;

    const vxBoss = (boss.x - boss.prevX) / Math.max(0.001, dt);
    boss.tilt += (clamp(vxBoss * 0.00075, -0.11, 0.11) - boss.tilt) * (1 - Math.exp(-7.0 * dt));

    // Periodic power-up drops during boss fights
    bossDropTimer -= dt;
    if (bossDropTimer <= 0) {
      bossDropTimer = rand(6.2, 8.8);
      const dropX = rand(48, W - 48);
      const pick = Math.random();
      const gType = player.hp < 55 ? "heal" : player.shield === 0 ? "shield" : pick < 0.35 ? "weapon" : pick < 0.68 ? "overdrive" : "shield";
      maybeDropPowerup(dropX, 42, true, gType);
    }

    if (boss.chargeGlow > 0) boss.chargeGlow = Math.max(0, boss.chargeGlow - dt * 1.8);

    // Laser telegraph/active for bosses 4 and 5 (supports twin beams for Boss 5!)
    if (boss.laserTelegraph > 0) {
      boss.laserTelegraph -= dt;
      boss.laserX += (player.x - boss.laserX) * Math.min(1, dt * 3.5);
      if (boss.laserTelegraph <= 0) {
        boss.laserActive = 1.1;
        shake = 8;
        window.sfx.bomb();
      }
    }
    if (boss.laserActive > 0) {
      boss.laserActive -= dt;
      if (boss.twinLaser) {
        const lx1 = boss.x - 56;
        const lx2 = boss.x + 56;
        if ((Math.abs(player.x - lx1) < 20 || Math.abs(player.x - lx2) < 20) && player.y > boss.y) {
          damagePlayer(24);
        }
      } else if (Math.abs(player.x - boss.laserX) < 20 && player.y > boss.y) {
        damagePlayer(24);
      }
    }

    // Attacks by boss style
    boss.fireTimer -= dt * rage;
    boss.specialTimer -= dt * rage;

    if (boss.style === 1) {
      // CORSÁRIO DE FERRO: Orbe carregado central + dardos laterais + leque de lâminas em arco
      if (boss.fireTimer <= 0) {
        boss.fireTimer = 1.05;
        shootAimed(boss.x, boss.y + 24, 215, 0, "#ff1e42", 5.2, "orb");
        shootAimed(boss.x - 24, boss.y + 18, 205, -0.18, "#ff3f6c", 3.8, "dart");
        shootAimed(boss.x + 24, boss.y + 18, 205, 0.18, "#ff3f6c", 3.8, "dart");
      }
      if (boss.specialTimer <= 0) {
        boss.specialTimer = 3.9;
        for (let i = -2; i <= 2; i++) {
          shootAimed(boss.x, boss.y + 28, 200, i * 0.24, "#ff6d00", 4.6, "scythe");
        }
      }
    } else if (boss.style === 2) {
      // RAINHA XENO: espiral contínua de cristais rotativos + foices laterais e orbes
      if (boss.fireTimer <= 0) {
        boss.fireTimer = 0.26;
        boss.spiralAng += 0.42;
        const spd = 195;
        for (const off of [0, Math.PI]) {
          const a = boss.spiralAng + off;
          eBullets.push({
            x: boss.x,
            y: boss.y + 20,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd,
            r: 4.0,
            color: "#ff2ea6",
            kind: "crystal",
            rot: a,
            spin: 5.2,
            t: boss.t,
          });
        }
      }
      if (boss.specialTimer <= 0) {
        boss.specialTimer = 3.2;
        for (const side of [-1, 1]) {
          shootAimed(boss.x + side * 34, boss.y + 18, 240, 0, "#ff1e42", 5.2, "orb");
          shootAimed(boss.x + side * 34, boss.y + 18, 225, side * 0.22, "#ff6d00", 4.6, "scythe");
        }
      }
    } else if (boss.style === 3) {
      // SENTINELA AZUL: torres duplas de lâminas + anel de orbes + feixe pesado carmesim periódico
      if (boss.fireTimer <= 0) {
        boss.fireTimer = 0.78;
        for (const side of [-1, 1]) {
          shootAimed(boss.x + side * 36, boss.y + 20, 230, -0.14, "#ff6d00", 4.5, "scythe");
          shootAimed(boss.x + side * 36, boss.y + 20, 230, 0.14, "#ff1e42", 3.8, "dart");
        }
      }
      if (boss.specialTimer <= 0) {
        boss.specialTimer = 3.2;
        boss.attackStep = (boss.attackStep + 1) % 2;
        if (boss.attackStep === 0) {
          shootRadial(boss.x, boss.y + 12, 12, 175, boss.t, "#ff1e42", 5.0, "orb");
        } else {
          boss.twinLaser = false;
          boss.laserX = player.x;
          boss.laserTelegraph = 0.85;
          shootRadial(boss.x, boss.y + 12, 8, 165, boss.t, "#ff2ea6", 4.2, "crystal");
        }
      }
    } else if (boss.style === 4) {
      // ESCORPIÃO SOLAR: Pinça de foices solares + anel de orbes carregados + feixe pesado carmesim!
      if (boss.fireTimer <= 0) {
        boss.fireTimer = hpRatio < 0.45 ? 0.56 : 0.72;
        boss.chargeGlow = 0.75;
        for (const side of [-1, 1]) {
          const clawX = boss.x + side * 46;
          const clawY = boss.y + 42;
          shootAimed(clawX, clawY, 245, -0.14 * side, "#ff6d00", 4.6, "scythe");
          shootAimed(clawX, clawY, 225, 0.14 * side, "#ff1e42", 3.8, "dart");
        }
      }
      if (boss.specialTimer <= 0) {
        boss.specialTimer = hpRatio < 0.45 ? 2.8 : 3.5;
        boss.attackStep = (boss.attackStep + 1) % 3;
        boss.chargeGlow = 1.0;

        if (boss.attackStep === 0) {
          shootRadial(boss.x, boss.y + 12, 12, 195, boss.t * 1.4, "#ff1e42", 5.2, "orb");
          for (let i = -2; i <= 2; i++) {
            shootAimed(boss.x, boss.y - 38, 255, i * 0.18, "#ff2ea6", 4.2, "crystal");
          }
        } else if (boss.attackStep === 1) {
          // Feixe de Laser Pesado (Telegraph ~0.85s + Beam carmesim)
          boss.twinLaser = false;
          boss.laserX = player.x;
          boss.laserTelegraph = 0.85;
          burstParticles(boss.x, boss.y + 20, "#ff3f6c", 18, 160, 3.5);
        } else {
          for (let i = -3; i <= 3; i++) {
            shootAimed(boss.x, boss.y + 26, 235, i * 0.22, "#ff6d00", 4.6, "scythe");
          }
          shootRadial(boss.x, boss.y, 8, 160, boss.t * 2.2, "#ff2ea6", 4.2, "crystal");
        }
      }
    } else {
      // IMPERADOR ÔMEGA (Boss Final): espirais carmesim/magenta + salvas de orbes + foices + raios gêmeos!
      if (boss.fireTimer <= 0) {
        boss.fireTimer = hpRatio < 0.4 ? 0.22 : 0.3;
        boss.spiralAng += hpRatio < 0.5 ? 0.46 : 0.36;
        const arms = hpRatio < 0.45 ? 4 : 3;
        for (let a = 0; a < arms; a++) {
          const ang = boss.spiralAng + (Math.PI * 2 * a) / arms;
          const isCrystal = a % 2 === 1;
          eBullets.push({
            x: boss.x,
            y: boss.y + 16,
            vx: Math.cos(ang) * 210,
            vy: Math.sin(ang) * 210,
            r: 3.9,
            color: isCrystal ? "#ff2ea6" : "#ff1e42",
            kind: isCrystal ? "crystal" : "dart",
            rot: ang,
            spin: isCrystal ? 5.5 : 0,
            t: boss.t,
          });
        }
      }
      if (boss.specialTimer <= 0) {
        boss.specialTimer = hpRatio < 0.45 ? 2.4 : 3.2;
        boss.attackStep = (boss.attackStep + 1) % 4;
        boss.chargeGlow = 1.0;

        if (boss.attackStep === 0) {
          const cannons = [-74, -46, 46, 74];
          for (const cx of cannons) {
            burstParticles(boss.x + cx, boss.y + 34, "#ff1e42", 6, 95, 2.5);
            shootAimed(boss.x + cx, boss.y + 34, 275, 0, "#ff1e42", 5.2, "orb");
            shootAimed(boss.x + cx, boss.y + 34, 240, cx < 0 ? -0.14 : 0.14, "#ff6d00", 4.5, "scythe");
          }
        } else if (boss.attackStep === 1) {
          // Anel Duplo Contra-Rotativo (Orbes carmesim + Cristais magenta)
          shootRadial(boss.x, boss.y + 10, 14, 195, boss.t * 1.2, "#ff1e42", 5.0, "orb");
          shootRadial(boss.x, boss.y + 10, 12, 155, -boss.t * 1.5, "#ff2ea6", 4.2, "crystal");
        } else if (boss.attackStep === 2) {
          // Raios Gêmeos Pesados (~0.85s telegraph) + leque de lâminas em arco
          boss.twinLaser = true;
          boss.laserTelegraph = 0.85;
          for (let i = -2; i <= 2; i++) {
            shootAimed(boss.x, boss.y + 26, 230, i * 0.24, "#ff6d00", 4.6, "scythe");
          }
        } else {
          for (let i = -3; i <= 3; i++) {
            shootAimed(boss.x, boss.y + 24, 245, i * 0.17, "#ff6d00", 4.6, "scythe");
          }
          if (hpRatio < 0.55) {
            shootRadial(boss.x, boss.y + 8, 16, 175, boss.t * 2.0, "#ff1e42", 5.0, "orb");
          }
        }
      }
    }
  }

  function handleBossDefeated() {
    boss.alive = false;
    eBullets = [];
    shake = 24;
    flashColor = "#ffbe3b";
    flashAlpha = 0.72;
    score += 2000 * (stageIdx + 1);
    window.sfx.bossExplode();
    for (let i = 0; i < 4; i++) {
      burstParticles(boss.x + rand(-40, 40), boss.y + rand(-30, 30), i % 2 === 0 ? boss.color : boss.accent, 22, 240, 4.5);
    }

    if (stageIdx < STAGES.length - 1) {
      window.sfx.stageClear();
      stageClearTimer = 3.2;
      stageClearWarpTriggered = false;
      showBanner(`FASE ${stageIdx + 1} CONCLUÍDA`, `${boss.name} DESTRUÍDO!`, "Coletando espólios...", 1.65);
      maybeDropPowerup(boss.x - 28, boss.y, true, "weapon");
      maybeDropPowerup(boss.x + 28, boss.y, true, "heal");
    } else {
      // Vitória Final!
      stopAllMusic();
      window.sfx.victory();
      state = "victory";
      setTimeout(() => {
        showVictoryScreen();
      }, 950);
    }
    updateHUD();
  }

  function showVictoryScreen() {
    hudEl.classList.add("hidden");
    bombBtn.classList.add("hidden");
    bannerEl.classList.add("hidden");
    finalScoreEl.textContent = score.toLocaleString("pt-BR");
    victoryScreen.classList.remove("hidden");

    // Attempt autoplay of final audio (may work since user interacted recently)
    if (REWARD.audioPath) {
      finalAudioEl.currentTime = 0;
      finalAudioEl.play().then(() => {
        audioBtnIcon.textContent = "⏸";
        audioBtnLabel.textContent = "Pausar áudio";
        finalAudioBar.classList.remove("hidden");
        finalAudioFallback.classList.add("hidden");
      }).catch(() => {
        audioBtnIcon.textContent = "▶";
        audioBtnLabel.textContent = REWARD.audioLabel || "Ouvir mensagem de áudio";
      });
    }
  }

  function stopFinalAudio() {
    finalAudioEl.pause();
    finalAudioEl.currentTime = 0;
    audioBtnIcon.textContent = "▶";
    audioBtnLabel.textContent = REWARD.audioLabel || "Ouvir mensagem de áudio";
  }

  // ==================== UPDATE LOOP ====================
  function update(dt) {
    time += dt;
    const warpMul = 1 + starWarp * 6.5;
    gridScroll = (gridScroll + (state === "playing" ? 130 * warpMul : 50) * dt) % 44;

    // Stars always scroll
    for (const s of stars) {
      s.y += s.speed * (state === "playing" ? 1.15 * warpMul : 0.45) * dt;
      if (s.y > H + 4) {
        s.y = -4;
        s.x = Math.random() * W;
      }
    }

    // Particles and fireworks even on victory screen
    if (state === "victory" && Math.random() < dt * 2.8) {
      const fx = rand(40, W - 40);
      const fy = rand(60, H * 0.65);
      const col = ["#2cf6ff", "#ff2ea6", "#ffbe3b", "#4eff91", "#c678ff"][Math.floor(Math.random() * 5)];
      burstParticles(fx, fy, col, 18, 170, 3.2);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }

    if (shake > 0) shake = Math.max(0, shake - dt * 42);
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 1.8);

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.classList.add("hidden");
    }

    if (state !== "playing") return;

    // Stage transition & player movement
    if (stageClearTimer > 0 && stageClearTimer <= 1.5) {
      // Phase B: Hyper-Boost Warp-Out
      if (!stageClearWarpTriggered) {
        stageClearWarpTriggered = true;
        window.sfx.warp();
        showBanner("HIPERESPAÇO", `SETOR ${stageIdx + 2}`, "Iniciando salto estelar...", 1.35);
      }
      const warpT = 1 - stageClearTimer / 1.5;
      player.x += (W * 0.5 - player.x) * Math.min(1, dt * 6.5);
      player.tilt *= Math.pow(0.04, dt);

      if (warpT < 0.24) {
        player.y += 42 * dt;
        starWarp = Math.min(0.55, starWarp + dt * 1.6);
      } else {
        starWarp = Math.min(1.85, starWarp + dt * 2.5);
        const accel = (warpT - 0.24) / 0.76;
        const boostSp = 240 + accel * accel * 1480;
        player.y -= boostSp * dt;

        if (Math.random() < dt * 45) {
          particles.push({
            x: player.x + rand(-8, 8),
            y: player.y + 24,
            vx: rand(-24, 24),
            vy: rand(220, 420),
            size: rand(2.2, 4.0),
            color: Math.random() < 0.5 ? "#2cf6ff" : "#fff5c2",
            life: 0.24,
            maxLife: 0.24,
          });
        }
      }

      if (stageClearTimer < 0.42) {
        transitionFade = clamp(1 - stageClearTimer / 0.42, 0, 1);
      }
    } else if (stageEntryTimer > 0) {
      // Phase C: Next Stage Fly-In
      stageEntryTimer = Math.max(0, stageEntryTimer - dt);
      const totalEntry = stageIdx > 0 ? 0.95 : 0.65;
      const p = 1 - stageEntryTimer / totalEntry;
      const eased = 1 - Math.pow(1 - p, 3);
      player.x = W * 0.5;
      player.y = (H + 48) + ((H * 0.82) - (H + 48)) * eased;
      player.tilt *= Math.pow(0.04, dt);
      starWarp = Math.max(0, starWarp - dt * 1.6);
      transitionFade = Math.max(0, transitionFade - dt * 2.4);
    } else {
      // Normal manual keyboard movement
      let kx = 0;
      let ky = 0;
      if (keys["ArrowLeft"] || keys["KeyA"]) kx -= 1;
      if (keys["ArrowRight"] || keys["KeyD"]) kx += 1;
      if (keys["ArrowUp"] || keys["KeyW"]) ky -= 1;
      if (keys["ArrowDown"] || keys["KeyS"]) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const mag = Math.hypot(kx, ky);
        const sp = 360;
        player.x = clamp(player.x + (kx / mag) * sp * dt, 24, W - 24);
        player.y = clamp(player.y + (ky / mag) * sp * dt, 78, H - 34);
        player.tilt += ((kx / mag) * 0.35 - player.tilt) * Math.min(1, dt * 14);
      } else {
        player.tilt *= Math.pow(0.08, dt);
      }
      starWarp = Math.max(0, starWarp - dt * 2.0);
      transitionFade = Math.max(0, transitionFade - dt * 2.4);
    }

    if (player.invuln > 0) player.invuln -= dt;
    if (player.overdrive > 0) {
      player.overdrive -= dt;
      if (player.overdrive < 0) player.overdrive = 0;
    }

    // Auto-fire (disabled during stage transitions so shooting stops cleanly)
    if (!isStageTransitioning()) {
      player.fireCd -= dt;
      const baseRate = player.overdrive > 0 ? 0.085 : 0.145;
      if (player.fireCd <= 0) {
        player.fireCd = baseRate;
        firePlayerWeapons();
      }

      player.missileCd -= dt;
      if (player.missileCd <= 0) {
        player.missileCd = player.overdrive > 0 ? 0.55 : 0.9;
        fireHomingMissile();
      }
    }

    // Stage clear countdown (do NOT return early so bullets, flashes & powerups finish updating cleanly)
    if (stageClearTimer > 0) {
      stageClearTimer -= dt;
      if (stageClearTimer <= 0) {
        startStage(stageIdx + 1);
        return;
      }
    }

    // Wave spawning
    if (!bossSpawned && !isStageTransitioning()) {
      if (spawnQueue.length > 0) {
        spawnTimer += dt;
        while (spawnQueue.length > 0 && spawnQueue[0].delay <= spawnTimer) {
          spawnEnemy(spawnQueue.shift());
        }
      } else if (enemies.length === 0) {
        const st = STAGES[stageIdx];
        if (waveIdx < st.waves.length - 1) {
          betweenWaveTimer += dt;
          if (betweenWaveTimer >= 0.85) {
            betweenWaveTimer = 0;
            waveIdx++;
            spawnTimer = 0;
            queueWave(waveIdx);
          }
        } else {
          // Boss warning!
          if (bossWarningTimer === 0) {
            window.sfx.bossWarning();
            playTrack(`boss${stageIdx + 1}`);
            showBanner("ALERTA MÁXIMO", st.boss.name, "Prepare-se para o combate!", 2.2);
          }
          bossWarningTimer += dt;
          if (bossWarningTimer >= 2.2) {
            spawnBoss();
          }
        }
      }
    }

    // Update muzzle flashes & impact micro-flashes
    for (let i = muzzleFlashes.length - 1; i >= 0; i--) {
      muzzleFlashes[i].life -= dt;
      if (muzzleFlashes[i].life <= 0) muzzleFlashes.splice(i, 1);
    }
    for (let i = hitFlashes.length - 1; i >= 0; i--) {
      hitFlashes[i].life -= dt;
      if (hitFlashes[i].life <= 0) hitFlashes.splice(i, 1);
    }

    // Update player bullets
    for (let i = pBullets.length - 1; i >= 0; i--) {
      const b = pBullets[i];
      if (b.homing) {
        let target = null;
        let best = Infinity;
        for (const e of enemies) {
          const d = distSq(b.x, b.y, e.x, e.y);
          if (d < best) { best = d; target = e; }
        }
        if (!target && boss && boss.alive) target = boss;
        if (target) {
          const desired = Math.atan2(target.y - b.y, target.x - b.x);
          const sp = 440;
          b.vx += (Math.cos(desired) * sp - b.vx) * Math.min(1, dt * 8.5);
          b.vy += (Math.sin(desired) * sp - b.vy) * Math.min(1, dt * 8.5);
        }
        // Rastro de fumaça/propulsão nos micro-mísseis teleguiados
        b.smokeTimer = (b.smokeTimer || 0) - dt;
        if (b.smokeTimer <= 0) {
          b.smokeTimer = 0.032;
          const backA = Math.atan2(-b.vy, -b.vx);
          particles.push({
            x: b.x + Math.cos(backA) * 9,
            y: b.y + Math.sin(backA) * 9,
            vx: Math.cos(backA) * 35 + rand(-18, 18),
            vy: Math.sin(backA) * 35 + rand(-18, 18),
            size: rand(2.0, 3.4),
            color: Math.random() < 0.45 ? "#ff9b2e" : "rgba(195, 220, 255, 0.65)",
            life: 0.22,
            maxLife: 0.22,
          });
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -36 || b.x < -36 || b.x > W + 36) {
        pBullets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        if (e.entryTimer > 0) continue;
        if (distSq(b.x, b.y, e.x, e.y) <= (e.r + b.r) ** 2) {
          e.hp -= b.dmg;
          e.hitFlash = 0.08;
          hit = true;
          spawnHitSparks(b.x, b.y, b.vx, b.vy, b.color);
          window.sfx.hit(e.type === "tank" || e.type === "shooter");
          break;
        }
      }
      if (!hit && boss && boss.alive) {
        if (distSq(b.x, b.y, boss.x, boss.y) <= (boss.radius + b.r) ** 2) {
          boss.hp -= b.dmg;
          boss.hitFlash = 0.07;
          hit = true;
          spawnHitSparks(b.x, b.y, b.vx, b.vy, b.color);
          if (boss.hp <= 0) handleBossDefeated();
          else window.sfx.hit(true);
        }
      }
      if (hit) pBullets.splice(i, 1);
    }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.t += dt;
      if (e.hitFlash > 0) e.hitFlash -= dt;

      // Arrival animation (wormhole / lightspeed / hypervelocity / quantum)
      if (e.entryTimer > 0) {
        e.entryTimer = Math.max(0, e.entryTimer - dt);
        const p = 1 - e.entryTimer / e.entryDur;
        if (e.entryStyle === "hypervelocity") {
          const eased = 1 - Math.pow(1 - p, 4);
          e.y = e.entryStartY + (e.entryTargetY - e.entryStartY) * eased;
        } else if (e.entryStyle === "lightspeed") {
          const eased = 1 - Math.pow(2, -9 * p);
          e.y = e.entryStartY + (e.entryTargetY - e.entryStartY) * eased;
        }
        if (e.entryTimer <= 0) {
          e.y = e.entryTargetY;
          const fxCol = e.entryStyle === "wormhole" ? "#c678ff" : e.entryStyle === "quantum" ? "#ffbe3b" : "#2cf6ff";
          burstParticles(e.x, e.y, fxCol, 6, 95, 2.2);
        }
        continue;
      }

      if (e.type === "kamikaze") {
        const dx = player.x - e.x;
        const zigzag = e.movePattern === "swoop" ? Math.sin(e.t * 5.2 + e.phase) * 95 : 0;
        e.x += (clamp(dx * 1.35, -135, 135) + zigzag) * dt;
        e.y += e.speed * (e.movePattern === "dash" && e.t > 0.7 ? 1.25 : 1) * dt;
      } else if (e.type === "shooter" || e.type === "tank") {
        if (e.y < e.stopY) {
          e.y += e.speed * dt;
        } else if (e.movePattern === "figure8") {
          e.x += Math.cos(e.t * 1.55 + e.phase) * 86 * dt;
          e.y += Math.sin(e.t * 3.1 + e.phase) * 28 * dt;
        } else if (e.movePattern === "orbit") {
          e.x += Math.cos(e.t * 1.9 + e.phase) * 70 * dt;
          e.y += Math.sin(e.t * 1.9 + e.phase) * 34 * dt;
        } else {
          // strafe
          e.x += Math.sin(e.t * 1.45 + e.phase) * 95 * dt;
        }
        e.y = clamp(e.y, 48, H * 0.56);
      } else {
        // drone & fighter varied maneuvers
        if (e.movePattern === "swoop") {
          e.y += e.speed * dt;
          e.x += Math.cos(e.t * 2.1 + e.phase) * 115 * e.dir * dt;
        } else if (e.movePattern === "orbit") {
          e.y += e.speed * 0.68 * dt + Math.sin(e.t * 3.2 + e.phase) * 42 * dt;
          e.x += Math.cos(e.t * 3.2 + e.phase) * 85 * dt;
        } else if (e.movePattern === "dash") {
          const burst = Math.sin(e.t * 3.2 + e.phase) > 0.25 ? 1.65 : 0.45;
          e.y += e.speed * burst * dt;
          e.x += e.dir * (burst > 1 ? 65 : 18) * dt;
        } else if (e.movePattern === "strafe") {
          e.y += e.speed * 0.78 * dt;
          e.x += Math.sign(Math.sin(e.t * 1.6 + e.phase)) * 78 * dt;
        } else {
          // classic sine
          e.y += e.speed * dt;
          e.x += Math.sin(e.t * 2.5 + e.phase) * e.drift * dt;
        }
      }
      // Smart IA: enemies notice and gently dodge incoming player lasers!
      const dodgePower = e.type === "tank" ? 38 : e.type === "shooter" ? 68 : e.type === "fighter" ? 95 : 74;
      const dodgeInput = computeLaserDodge(e.x, e.y, e.r, 155, dodgePower);
      e.dodgeVel = (e.dodgeVel || 0) + (dodgeInput - (e.dodgeVel || 0)) * (1 - Math.exp(-6.5 * dt));
      e.x += e.dodgeVel * dt;
      // Keep healthy spacing from the bottom/player when circling
      if (e.type !== "kamikaze" && e.y > player.y - 75 && e.y < H * 0.85) {
        e.x += (e.x < player.x ? -1 : 1) * 40 * dt;
      }
      e.x = clamp(e.x, 22, W - 22);

      // Enemy fire (Dardos carmesim para comuns, Cristais rotativos magenta para médios/elite)
      e.fireCd -= dt;
      if (e.fireCd <= 0 && e.y > 24 && e.y < H * 0.72) {
        const eliteUnit = e.spriteSet === "cyber";
        if (e.type === "drone") {
          e.fireCd = rand(2.0, 3.0);
          shootAimed(e.x, e.y + 12, 180, 0, "#ff1e42", 3.4, eliteUnit ? "crystal" : "dart");
        } else if (e.type === "fighter") {
          e.fireCd = rand(1.5, 2.3);
          shootAimed(e.x, e.y + 14, 200, 0, "#ff1e42", 3.6, eliteUnit ? "crystal" : "dart");
        } else if (e.type === "shooter") {
          e.fireCd = rand(1.5, 2.1);
          shootAimed(e.x, e.y + 16, 195, -0.18, "#ff2ea6", 4.0, "crystal");
          shootAimed(e.x, e.y + 16, 195, 0.18, "#ff2ea6", 4.0, "crystal");
        } else if (e.type === "tank") {
          e.fireCd = rand(1.7, 2.4);
          shootRadial(e.x, e.y + 10, 6, 155, e.t, "#ff2ea6", 4.2, "crystal");
        }
      }

      // Killed
      if (e.hp <= 0) {
        score += e.score;
        const big = e.type === "tank" || e.type === "shooter";
        window.sfx.enemyExplode(big);
        burstParticles(e.x, e.y, e.color, big ? 22 : 13, big ? 190 : 140, big ? 4 : 3);
        maybeDropPowerup(e.x, e.y, false);
        enemies.splice(i, 1);
        continue;
      }

      // Collide with player
      if (distSq(e.x, e.y, player.x, player.y) <= (e.r + player.radius - 4) ** 2) {
        damagePlayer(22);
        e.hp = 0;
        burstParticles(e.x, e.y, e.color, 12, 140, 3);
        enemies.splice(i, 1);
        continue;
      }

      if (e.y > H + 50) enemies.splice(i, 1);
    }

    // Update boss
    updateBoss(dt);

    // Update enemy bullets (hitboxes justas alinhadas ao núcleo central)
    const playerCoreR = player.radius * 0.62; // ~9.3px: hitbox justa para esquiva precisa no mobile
    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.t = (b.t || 0) + dt;
      if (b.spin) b.rot = (b.rot || 0) + b.spin * dt;

      if (b.y > H + 34 || b.y < -44 || b.x < -44 || b.x > W + 44) {
        eBullets.splice(i, 1);
        continue;
      }
      if (distSq(b.x, b.y, player.x, player.y) <= (b.r + playerCoreR) ** 2) {
        eBullets.splice(i, 1);
        damagePlayer(16);
      }
    }

    // Update powerups (with gentle magnetic pull when close to the ship)
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.t += dt;
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < 105 && d > 1) {
        const pull = (1 - d / 105) * 320;
        p.x += (dx / d) * pull * dt;
        p.y += (dy / d) * pull * dt;
      } else {
        p.y += p.vy * dt;
        p.x += Math.sin(p.t * 3.5) * 20 * dt;
      }
      if (d <= p.r + player.radius + 10) {
        applyPowerup(p);
        powerups.splice(i, 1);
        continue;
      }
      if (p.y > H + 36) powerups.splice(i, 1);
    }

    // Update floating texts
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const ft = floatTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatTexts.splice(i, 1);
    }

    updateHUD();
  }

  // ==================== RENDER ====================
  function drawBackground() {
    const st = STAGES[stageIdx];
    ctx.fillStyle = "#06040f";
    ctx.fillRect(0, 0, W, H);

    // Scrolling space map image for this stage
    const bgImg = SPRITES.bg[st.bgIdx];
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const tileH = Math.max(H, Math.round(W * (bgImg.naturalHeight / bgImg.naturalWidth)));
      const scrollY = (time * (state === "playing" ? 42 * (1 + starWarp * 4.5) : 16)) % tileH;
      ctx.drawImage(bgImg, 0, scrollY - tileH, W, tileH);
      ctx.drawImage(bgImg, 0, scrollY, W, tileH);
      // Readability tint
      ctx.fillStyle = st.bgTint || "rgba(6, 4, 15, 0.35)";
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle colored nebula glow
    const g1 = ctx.createRadialGradient(W * 0.25, H * 0.28, 10, W * 0.25, H * 0.28, W * 0.7);
    g1.addColorStop(0, st.nebulaA);
    g1.addColorStop(1, "transparent");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(W * 0.8, H * 0.65, 10, W * 0.8, H * 0.65, W * 0.75);
    g2.addColorStop(0, st.nebulaB);
    g2.addColorStop(1, "transparent");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Parallax stars for depth & speed feeling (stretch into hyperspace lines during warp)
    for (const s of stars) {
      ctx.globalAlpha = s.alpha * 0.85;
      ctx.fillStyle = starWarp > 0.4 && Math.random() < 0.35 ? "#2cf6ff" : s.hue;
      if (starWarp > 0.05) {
        const streakH = s.size * (1 + starWarp * 14);
        ctx.fillRect(s.x, s.y - streakH * 0.5, s.size, streakH);
      } else {
        ctx.fillRect(s.x, s.y, s.size, s.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawPlayer() {
    if (!player || state === "gameover") return;
    if (player.invuln > 0 && Math.floor(time * 16) % 2 === 0) return;

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.tilt * 0.35);

    const shipGlow = player.overdrive > 0
      ? "#ffbe3b"
      : selectedShip === "red"
        ? "#ff3f6c"
        : selectedShip === "gold"
          ? "#ffbe3b"
          : "#2cf6ff";

    // Shield bubble
    if (player.shield > 0) {
      ctx.save();
      const pulse = 1 + Math.sin(time * 6) * 0.06;
      ctx.strokeStyle = `rgba(108, 140, 255, ${0.45 + player.shield * 0.16})`;
      ctx.fillStyle = "rgba(44, 246, 255, 0.09)";
      ctx.lineWidth = 2 + player.shield * 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, 32 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Engine flame (flares into hyper-afterburner during stage warp)
    const warpFlame = isPlayerControlLocked() ? 18 + starWarp * 22 : 0;
    const flameLen = 14 + Math.sin(time * 42) * 5 + (player.overdrive > 0 ? 10 : 0) + warpFlame;
    ctx.save();
    ctx.shadowColor = warpFlame > 0 ? "#2cf6ff" : (player.overdrive > 0 ? "#ffbe3b" : "#ff6c3f");
    ctx.shadowBlur = warpFlame > 0 ? 18 : 12;
    ctx.fillStyle = warpFlame > 0 ? "#2cf6ff" : (player.overdrive > 0 ? "#ffbe3b" : "#ff8f3f");
    ctx.beginPath();
    ctx.moveTo(-6, 18);
    ctx.lineTo(6, 18);
    ctx.lineTo(0, 18 + flameLen);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fff5c2";
    ctx.beginPath();
    ctx.moveTo(-3, 18);
    ctx.lineTo(3, 18);
    ctx.lineTo(0, 18 + flameLen * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Sprite evoluindo com o nível da arma (1 a 5)
    const lv = clamp(player.weaponLv, 1, 5);
    const sprite = SPRITES.player[selectedShip]?.[lv] || SPRITES.player.blue[lv];
    const targetDim = 50 + (lv - 1) * 6; // Lv1=50px -> Lv5=74px

    ctx.save();
    ctx.shadowColor = shipGlow;
    ctx.shadowBlur = player.overdrive > 0 ? 18 : 10;
    const drew = drawSpriteCentered(sprite, targetDim, 0);
    ctx.restore();

    if (!drew) {
      // Fallback caso a imagem ainda esteja carregando
      ctx.strokeStyle = shipGlow;
      ctx.fillStyle = "#0e1538";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(18, 11);
      ctx.lineTo(0, 6);
      ctx.lineTo(-18, 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawEnemy(e) {
    ctx.save();
    ctx.translate(e.x, e.y);

    const damaged = e.hp <= e.maxHp * 0.5;
    const isCyber = e.spriteSet === "cyber";
    const idx = clamp(e.spriteIdx ?? 0, 0, isCyber ? 4 : 5);
    const sprite = isCyber
      ? SPRITES.enemyCyber[idx]
      : (damaged ? SPRITES.enemyDmg[idx] : SPRITES.enemy[idx]);
    const sz = e.spriteSize || 48;

    // Arrival VFX before/around enemy sprite
    if (e.entryTimer > 0) {
      const p = clamp(1 - e.entryTimer / e.entryDur, 0, 1);

      if (e.entryStyle === "wormhole") {
        // Buraco de minhoca giratório (abre, segura e fecha)
        const portalScale = p < 0.3 ? p / 0.3 : (p > 0.75 ? (1 - p) / 0.25 : 1);
        const pr = (e.r + 14) * portalScale;
        if (pr > 1) {
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const g = ctx.createRadialGradient(0, 0, 1, 0, 0, pr);
          g.addColorStop(0, "rgba(255, 255, 255, 0.9)");
          g.addColorStop(0.35, "rgba(198, 120, 255, 0.75)");
          g.addColorStop(0.72, "rgba(44, 246, 255, 0.35)");
          g.addColorStop(1, "transparent");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, pr, 0, Math.PI * 2);
          ctx.fill();

          ctx.rotate(e.t * 8);
          ctx.strokeStyle = "rgba(44, 246, 255, 0.85)";
          ctx.lineWidth = 2;
          ctx.setLineDash([7, 5]);
          ctx.beginPath();
          ctx.arc(0, 0, pr * 0.88, 0, Math.PI * 2);
          ctx.stroke();

          ctx.rotate(-e.t * 14);
          ctx.strokeStyle = "rgba(255, 46, 166, 0.85)";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(0, 0, pr * 0.62, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        const shipScale = clamp((p - 0.12) / 0.68, 0.08, 1);
        ctx.save();
        ctx.globalAlpha = clamp((p - 0.1) / 0.6, 0, 1);
        ctx.scale(shipScale, shipScale);
        ctx.rotate((1 - shipScale) * 1.3);
        drawSpriteCentered(sprite, sz, 0);
        ctx.restore();
        ctx.restore();
        return;
      }

      if (e.entryStyle === "lightspeed") {
        // Feixe vertical de viagem na luz + estiramento fotônico
        const beamAlpha = p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;
        const beamW = (14 + e.r * 0.45) * (1 - p * 0.75);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = clamp(beamAlpha, 0, 1);
        ctx.fillStyle = "rgba(44, 246, 255, 0.35)";
        ctx.fillRect(-beamW, -e.y - 40, beamW * 2, e.y + 48);
        ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
        ctx.fillRect(-beamW * 0.35, -e.y - 40, beamW * 0.7, e.y + 48);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = clamp(p * 1.35, 0.15, 1);
        const sy = 1 + (1 - p) * 1.15;
        const sx = 1 - (1 - p) * 0.38;
        ctx.scale(sx, sy);
        drawSpriteCentered(sprite, sz, 0);
        ctx.restore();
        ctx.restore();
        return;
      }

      if (e.entryStyle === "hypervelocity") {
        // Rastro de pós-imagens em hiper-velocidade + anel de desaceleração
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (let step = 1; step <= 3; step++) {
          const dy = -step * 22 * (1 - p);
          ctx.save();
          ctx.translate(0, dy);
          ctx.globalAlpha = (0.36 - step * 0.09) * (1 - p * 0.4);
          drawSpriteCentered(sprite, sz, 0);
          ctx.restore();
        }
        // Linhas laterais de velocidade
        ctx.strokeStyle = `rgba(44, 246, 255, ${(1 - p) * 0.7})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-e.r * 0.85, -44 * (1 - p));
        ctx.lineTo(-e.r * 0.85, 10);
        ctx.moveTo(e.r * 0.85, -44 * (1 - p));
        ctx.lineTo(e.r * 0.85, 10);
        ctx.stroke();

        if (p > 0.68) {
          const rp = (p - 0.68) / 0.32;
          ctx.strokeStyle = `rgba(44, 246, 255, ${(1 - rp) * 0.8})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, e.r * (0.7 + rp * 1.1), 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();

        ctx.save();
        drawSpriteCentered(sprite, sz, 0);
        ctx.restore();
        ctx.restore();
        return;
      }

      // "quantum": materialização por varredura holográfica
      const scanY = -sz * 0.52 + sz * 1.04 * p;
      ctx.save();
      ctx.globalAlpha = clamp(p * 1.15, 0.12, 1) * (0.78 + 0.22 * Math.sin(e.t * 48));
      drawSpriteCentered(sprite, sz, 0);
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = "rgba(255, 190, 59, 0.9)";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-sz * 0.58, scanY);
      ctx.lineTo(sz * 0.58, scanY);
      ctx.stroke();

      ctx.strokeStyle = `rgba(44, 246, 255, ${(1 - p) * 0.75})`;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-sz * 0.45, -sz * 0.45, sz * 0.9, sz * 0.9);
      ctx.restore();

      ctx.restore();
      return;
    }

    ctx.save();
    if (e.spin) {
      ctx.rotate(e.t * e.spin);
    }
    if (e.hitFlash > 0) {
      ctx.filter = "brightness(2.2) saturate(0.4)";
    }
    const drew = drawSpriteCentered(sprite, sz, 0);
    ctx.restore();

    if (!drew) {
      ctx.strokeStyle = e.hitFlash > 0 ? "#fff" : e.color;
      ctx.fillStyle = "rgba(12, 8, 28, 0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Mini HP bar for all damaged enemies
    if (e.hp < e.maxHp) {
      const bw = Math.max(30, e.r * 1.9);
      ctx.fillStyle = "rgba(0,0,0,0.72)";
      ctx.fillRect(-bw / 2, -e.r - 12, bw, 4);
      ctx.fillStyle = damaged ? "#ff3f6c" : "#ffbe3b";
      ctx.fillRect(-bw / 2, -e.r - 12, bw * clamp(e.hp / e.maxHp, 0, 1), 4);
    }
    ctx.restore();
  }

  function drawBoss() {
    if (!boss || !boss.alive) return;

    // Feixe de Laser Pesado do Boss (Telegraph ~0.85s piscando + Beam grosso pulsante carmesim sem shadowBlur!)
    if (boss.laserTelegraph > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const blink = 0.45 + 0.55 * Math.abs(Math.sin(time * 24));
      const xs = boss.twinLaser ? [boss.x - 56, boss.x + 56] : [boss.laserX];
      for (const bx of xs) {
        // Halo estreito de aviso
        ctx.strokeStyle = `rgba(255, 30, 66, ${0.28 * blink})`;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(bx, boss.y + 22);
        ctx.lineTo(bx, H);
        ctx.stroke();

        // Linha fina de mira tracejada piscando
        ctx.strokeStyle = `rgba(255, 210, 220, ${0.9 * blink})`;
        ctx.setLineDash([12, 8]);
        ctx.lineDashOffset = -time * 140;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(bx, boss.y + 22);
        ctx.lineTo(bx, H);
        ctx.stroke();
        ctx.setLineDash([]);

        // Esfera de carga crescendo na boca do canhão
        const chargeR = 12 + (1 - clamp(boss.laserTelegraph / 0.85, 0, 1)) * 12;
        const cg = ctx.createRadialGradient(bx, boss.y + 22, 1, bx, boss.y + 22, chargeR);
        cg.addColorStop(0, "#ffffff");
        cg.addColorStop(0.45, "rgba(255, 30, 66, 0.85)");
        cg.addColorStop(1, "rgba(217, 4, 41, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(bx, boss.y + 22, chargeR, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (boss.laserActive > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const pulse = 1 + Math.sin(time * 38) * 0.12;
      const halfW = 28 * pulse;
      const xs = boss.twinLaser ? [boss.x - 56, boss.x + 56] : [boss.laserX];
      for (const bx of xs) {
        const y0 = boss.y + 18;
        const bh = H - y0;
        // Gradiente horizontal multicamadas (bordas carmesim energizadas + núcleo branco quente)
        const lg = ctx.createLinearGradient(bx - halfW, 0, bx + halfW, 0);
        lg.addColorStop(0, "rgba(217, 4, 41, 0)");
        lg.addColorStop(0.18, "rgba(217, 4, 41, 0.55)");
        lg.addColorStop(0.36, "rgba(255, 45, 85, 0.92)");
        lg.addColorStop(0.46, "#ffffff");
        lg.addColorStop(0.54, "#ffffff");
        lg.addColorStop(0.64, "rgba(255, 45, 85, 0.92)");
        lg.addColorStop(0.82, "rgba(217, 4, 41, 0.55)");
        lg.addColorStop(1, "rgba(217, 4, 41, 0)");
        ctx.fillStyle = lg;
        ctx.fillRect(bx - halfW, y0, halfW * 2, bh);

        // Anéis de descarga correndo pelo feixe
        const ringStep = 64;
        const offset = (time * 520) % ringStep;
        ctx.strokeStyle = "rgba(255, 225, 230, 0.65)";
        ctx.lineWidth = 2.2;
        for (let ry = y0 + offset; ry < H; ry += ringStep) {
          ctx.beginPath();
          ctx.ellipse(bx, ry, halfW * 0.68, 4.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Clarão na origem do feixe
        const mg = ctx.createRadialGradient(bx, y0, 2, bx, y0, halfW * 1.15);
        mg.addColorStop(0, "#ffffff");
        mg.addColorStop(0.45, "rgba(255, 38, 80, 0.85)");
        mg.addColorStop(1, "rgba(217, 4, 41, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath();
        ctx.arc(bx, y0, halfW * 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    const bobY = Math.sin(boss.t * 3.4) * 5;
    const breathe = 1 + Math.sin(boss.t * 4.2) * 0.032;
    ctx.translate(boss.x, boss.y + bobY);
    ctx.rotate(boss.tilt || 0);
    ctx.scale(breathe, breathe);

    // Pulsing aura behind boss
    const aura = ctx.createRadialGradient(0, 0, boss.radius * 0.2, 0, 0, boss.radius * 1.65);
    aura.addColorStop(0, boss.color + "44");
    aura.addColorStop(1, "transparent");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, boss.radius * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Engine plumes
    const plume = 18 + Math.sin(time * 28) * 6;
    ctx.fillStyle = boss.accent;
    ctx.globalAlpha = 0.75;
    for (const ex of [-boss.radius * 0.45, boss.radius * 0.45]) {
      ctx.beginPath();
      ctx.moveTo(ex - 10, -boss.radius * 0.4);
      ctx.lineTo(ex + 10, -boss.radius * 0.4);
      ctx.lineTo(ex, -boss.radius * 0.4 - plume);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Boss PNG sprite
    const sprite = SPRITES.boss[boss.spriteIdx || 1];
    ctx.save();
    if (boss.hitFlash > 0) {
      ctx.filter = "brightness(2.3) saturate(0.45)";
    } else if (boss.filter) {
      ctx.filter = boss.filter;
    }
    ctx.shadowColor = boss.color;
    ctx.shadowBlur = 18;
    const drew = drawSpriteCentered(sprite, boss.spriteSize || 160, 0);
    ctx.restore();

    if (!drew) {
      ctx.strokeStyle = boss.color;
      ctx.fillStyle = "#100726";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Brilho de carga nos ataques do Boss 4 (garras) e Boss 5 (reator + 4 canhões) sem shadowBlur
    if (boss.style === 4 && (boss.chargeGlow > 0.05 || boss.laserTelegraph > 0)) {
      const g = Math.max(boss.chargeGlow, boss.laserTelegraph > 0 ? 0.9 : 0);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const sx of [-46, 46]) {
        const cg = ctx.createRadialGradient(sx, 42, 0, sx, 42, 24 * g);
        cg.addColorStop(0, `rgba(255, 250, 210, ${0.9 * g})`);
        cg.addColorStop(0.5, `rgba(255, 110, 30, ${0.55 * g})`);
        cg.addColorStop(1, "transparent");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(sx, 42, 24 * g, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (boss.style === 5) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.rotate(boss.t * 2.8);
      ctx.strokeStyle = `rgba(255, 45, 85, ${0.42 + boss.chargeGlow * 0.45})`;
      ctx.lineWidth = 2.2;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 34 + boss.chargeGlow * 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-boss.t * 5.2);
      ctx.strokeStyle = `rgba(255, 180, 60, ${0.38 + boss.chargeGlow * 0.45})`;
      ctx.beginPath();
      ctx.arc(0, 0, 24 + boss.chargeGlow * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (boss.chargeGlow > 0.08) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        for (const cx of [-74, -46, 46, 74]) {
          const cg = ctx.createRadialGradient(cx, 34, 0, cx, 34, 18 * boss.chargeGlow);
          cg.addColorStop(0, `rgba(255, 240, 240, ${0.9 * boss.chargeGlow})`);
          cg.addColorStop(0.5, `rgba(255, 45, 85, ${0.55 * boss.chargeGlow})`);
          cg.addColorStop(1, "transparent");
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(cx, 34, 18 * boss.chargeGlow, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  function drawHexPath(radius) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i - Math.PI / 2;
      const hx = Math.cos(ang) * radius;
      const hy = Math.sin(ang) * radius;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
  }

  function drawPowerupPod(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const pulse = 1 + Math.sin(p.t * 6.0) * 0.06;
    const col = p.color;
    const inner = p.inner || "#ffffff";
    const R = p.r + 3; // levemente maior para destacar os detalhes

    // 1) Aura radial suave
    const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, R + 13);
    aura.addColorStop(0, col + "70");
    aura.addColorStop(0.55, col + "22");
    aura.addColorStop(1, "transparent");
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, R + 13, 0, Math.PI * 2);
    ctx.fill();

    // 2) Anel orbital com 2 nós de energia girando ao redor da cápsula
    ctx.save();
    ctx.rotate(p.t * 2.1);
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 7]);
    ctx.beginPath();
    ctx.arc(0, 0, R + 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(R + 5.5, 0, 2.2, 0, Math.PI * 2);
    ctx.arc(-(R + 5.5), 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.scale(pulse, pulse);

    // 3) Travas/aletas metálicas laterais da cápsula sci-fi
    ctx.fillStyle = "#263052";
    ctx.strokeStyle = col;
    ctx.lineWidth = 1.4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * (R - 2), -6);
      ctx.lineTo(side * (R + 4.5), -3.5);
      ctx.lineTo(side * (R + 4.5), 3.5);
      ctx.lineTo(side * (R - 2), 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 4) Corpo hexagonal metálico 3D com chanfro duplo
    ctx.shadowColor = col;
    ctx.shadowBlur = 15;
    drawHexPath(R);
    const bodyGrad = ctx.createLinearGradient(0, -R, 0, R);
    bodyGrad.addColorStop(0, "#2c365e");
    bodyGrad.addColorStop(0.45, "#11162e");
    bodyGrad.addColorStop(1, "#070914");
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = col;
    ctx.stroke();

    ctx.shadowBlur = 0;
    drawHexPath(R - 3.8);
    ctx.fillStyle = "rgba(6, 9, 22, 0.72)";
    ctx.fill();
    ctx.strokeStyle = inner;
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Reflexo especular de vidro no topo
    ctx.fillStyle = "rgba(255,255,255,0.14)";
    ctx.beginPath();
    ctx.ellipse(0, -R * 0.46, R * 0.46, R * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5) Arte vetorial detalhada e intuitiva para cada poder
    ctx.shadowColor = col;
    ctx.shadowBlur = 7;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (p.type === "weapon") {
      // Bateria de Mísseis / Canhões Gêmeos + Feixe Central
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-1.2, -12, 2.4, 16);
      for (const sx of [-6, 6]) {
        // Corpo do míssil/canhão
        ctx.fillStyle = inner;
        ctx.beginPath();
        ctx.moveTo(sx, -10.5);
        ctx.lineTo(sx + 2.8, -4.5);
        ctx.lineTo(sx + 2.8, 6.5);
        ctx.lineTo(sx - 2.8, 6.5);
        ctx.lineTo(sx - 2.8, -4.5);
        ctx.closePath();
        ctx.fill();
        // Aletas do míssil
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(sx - 2.8, 2);
        ctx.lineTo(sx - 4.8, 7.5);
        ctx.lineTo(sx - 2.8, 6.5);
        ctx.moveTo(sx + 2.8, 2);
        ctx.lineTo(sx + 4.8, 7.5);
        ctx.lineTo(sx + 2.8, 6.5);
        ctx.fill();
        // Chama na base
        ctx.fillStyle = "#fff4b8";
        ctx.beginPath();
        ctx.moveTo(sx - 1.6, 6.5);
        ctx.lineTo(sx + 1.6, 6.5);
        ctx.lineTo(sx, 11);
        ctx.closePath();
        ctx.fill();
      }
      // Seta de upgrade sutil sobre o centro
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-3.2, -8.5);
      ctx.lineTo(0, -11.5);
      ctx.lineTo(3.2, -8.5);
      ctx.stroke();
    } else if (p.type === "shield") {
      // Escudo Energético 3D com malha hexagonal interna
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9.2, -6.6);
      ctx.lineTo(7.8, 3.6);
      ctx.lineTo(0, 11.2);
      ctx.lineTo(-7.8, 3.6);
      ctx.lineTo(-9.2, -6.6);
      ctx.closePath();
      const sGrad = ctx.createLinearGradient(0, -11, 0, 11);
      sGrad.addColorStop(0, "rgba(180, 252, 255, 0.72)");
      sGrad.addColorStop(1, "rgba(44, 160, 255, 0.45)");
      ctx.fillStyle = sGrad;
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();

      // Malha hexagonal interna
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#ffffff";
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 1;
      drawHexPath(4.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(0, -4.2);
      ctx.moveTo(0, 4.2);
      ctx.lineTo(0, 10.2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (p.type === "heal") {
      // Módulo Med-Tech Blindado (caixa chanfrada + cruz 3D + nano-faíscas)
      ctx.fillStyle = "rgba(32, 200, 110, 0.28)";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-10, -8.5, 20, 17, 4);
      ctx.fill();
      ctx.stroke();
      // Alça superior do kit médico
      ctx.beginPath();
      ctx.roundRect(-4.5, -11.5, 9, 3.5, 1.5);
      ctx.stroke();
      // Cruz em relevo brilhante
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.roundRect(-2.6, -6.2, 5.2, 12.4, 1.4);
      ctx.roundRect(-6.2, -2.6, 12.4, 5.2, 1.4);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-1.1, -4.5, 2.2, 9);
      ctx.fillRect(-4.5, -1.1, 9, 2.2);
    } else if (p.type === "overdrive") {
      // Reator Overdrive: pás de turbina girando + raio de plasma duplo
      ctx.save();
      ctx.rotate(p.t * 4.5);
      ctx.strokeStyle = col;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -10.5);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;

      // Raio de alta voltagem com contorno duplo
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(3, -11.5);
      ctx.lineTo(-7.5, 1);
      ctx.lineTo(-0.5, 1);
      ctx.lineTo(-3, 11.5);
      ctx.lineTo(7.5, -1.2);
      ctx.lineTo(0.8, -1.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Ogiva Mega-EMP com ondas de choque em expansão
      const waveProg = (p.t * 1.4) % 1;
      ctx.strokeStyle = inner;
      ctx.globalAlpha = (1 - waveProg) * 0.75;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 4 + waveProg * 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Corpo da ogiva/bomba estilizada
      ctx.fillStyle = col;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -10.5);
      ctx.quadraticCurveTo(6.5, -4, 5.2, 5.5);
      ctx.lineTo(-5.2, 5.5);
      ctx.quadraticCurveTo(-6.5, -4, 0, -10.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Aletas traseiras da ogiva
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.lineTo(-8.5, 9);
      ctx.lineTo(-3, 7);
      ctx.moveTo(5, 3);
      ctx.lineTo(8.5, 9);
      ctx.lineTo(3, 7);
      ctx.fill();

      // Núcleo incandescente central
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, -1, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
    ctx.restore();
  }

  function render() {
    ctx.save();
    if (shake > 0) {
      ctx.translate(rand(-shake, shake), rand(-shake, shake));
    }

    drawBackground();

    // Power-ups (hexagonal sci-fi pods)
    for (const p of powerups) {
      drawPowerupPod(p);
    }

    // ==================== TIROS DO JOGADOR (PRÉ-RENDERIZADOS + RASTRO + LIGHTER) ====================
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    for (let i = 0; i < pBullets.length; i++) {
      const b = pBullets[i];
      const sp = PROJ_SPRITES[b.sprite] || PROJ_SPRITES.p_lance_cyan;
      const needsRot = b.homing || b.oriented || b.vx !== 0;
      const ang = needsRot ? Math.atan2(b.vy, b.vx) + Math.PI * 0.5 : 0;

      // Rastro de energia translúcido (Motion Trail) atrás dos projéteis rápidos
      if (b.trail) {
        const vMag = Math.hypot(b.vx, b.vy) || 1;
        const ux = b.vx / vMag;
        const uy = b.vy / vMag;
        for (let step = 1; step <= b.trail; step++) {
          const distBack = step * 11;
          const tx = b.x - ux * distBack;
          const ty = b.y - uy * distBack;
          const s = 1 - step * 0.22;
          ctx.globalAlpha = step === 1 ? 0.34 : 0.16;
          if (needsRot) {
            ctx.save();
            ctx.translate(tx, ty);
            ctx.rotate(ang);
            ctx.drawImage(sp.canvas, -sp.w * 0.5 * s, -sp.h * 0.5 * s, sp.w * s, sp.h * s);
            ctx.restore();
          } else {
            ctx.drawImage(sp.canvas, tx - sp.w * 0.5 * s, ty - sp.h * 0.5 * s, sp.w * s, sp.h * s);
          }
        }
        ctx.globalAlpha = 1;
      }

      if (needsRot) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.drawImage(sp.canvas, -sp.w * 0.5, -sp.h * 0.5, sp.w, sp.h);
        ctx.restore();
      } else {
        ctx.drawImage(sp.canvas, b.x - sp.w * 0.5, b.y - sp.h * 0.5, sp.w, sp.h);
      }
    }
    ctx.restore();

    // Enemies & Boss
    for (const e of enemies) drawEnemy(e);
    drawBoss();

    // Player
    drawPlayer();

    // Muzzle Flashes na ponta dos canhões da nave (2 a 3 frames)
    if (muzzleFlashes.length > 0 && player && state !== "gameover") {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < muzzleFlashes.length; i++) {
        const mf = muzzleFlashes[i];
        const sp = mf.isGold ? PROJ_SPRITES.muzzle_gold : PROJ_SPRITES.muzzle_cyan;
        const prog = clamp(mf.life / mf.maxLife, 0, 1);
        const s = mf.scale * (0.7 + 0.45 * prog);
        const fx = player.x + mf.ox;
        const fy = player.y + mf.oy;
        ctx.globalAlpha = prog;
        ctx.drawImage(sp.canvas, fx - sp.w * 0.5 * s, fy - sp.h * 0.5 * s, sp.w * s, sp.h * s);
      }
      ctx.restore();
    }

    // ==================== TIROS DOS INIMIGOS E CHEFES (SPRITE CACHE, ZERO SHADOWBLUR) ====================
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < eBullets.length; i++) {
      const b = eBullets[i];
      const kind = b.kind || "dart";

      if (kind === "orb") {
        // Boss: Orbe de Plasma Carregado (núcleo pulsante + anel externo giratório carmesim)
        const core = PROJ_SPRITES.b_orb_core;
        const ring = PROJ_SPRITES.b_orb_ring;
        const pulse = 0.92 + 0.12 * Math.sin((b.t || 0) * 14);
        const cw = core.w * pulse;
        const ch = core.h * pulse;
        ctx.drawImage(core.canvas, b.x - cw * 0.5, b.y - ch * 0.5, cw, ch);

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot || 0);
        ctx.drawImage(ring.canvas, -ring.w * 0.5, -ring.h * 0.5, ring.w, ring.h);
        ctx.restore();
      } else if (kind === "crystal") {
        // Inimigos médios/elite: Cristais rotativos magenta/roxo
        const sp = PROJ_SPRITES.e_crystal_magenta;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot || 0);
        ctx.drawImage(sp.canvas, -sp.w * 0.5, -sp.h * 0.5, sp.w, sp.h);
        ctx.restore();
      } else {
        // Dardos de Plasma (comuns) ou Lâminas em Arco / Foices (Boss) orientados no vetor de movimento
        const sp = kind === "scythe" ? PROJ_SPRITES.b_scythe_orange : PROJ_SPRITES.e_dart_red;
        const ang = Math.atan2(b.vy, b.vx) + Math.PI * 0.5;
        const vMag = Math.hypot(b.vx, b.vy) || 1;

        // Rastro curto translúcido atrás dos dardos/lâminas rápidos
        if (vMag > 185) {
          const tx = b.x - (b.vx / vMag) * 9;
          const ty = b.y - (b.vy / vMag) * 9;
          ctx.save();
          ctx.globalAlpha = 0.28;
          ctx.translate(tx, ty);
          ctx.rotate(ang);
          ctx.drawImage(sp.canvas, -sp.w * 0.42, -sp.h * 0.42, sp.w * 0.84, sp.h * 0.84);
          ctx.restore();
        }

        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(ang);
        ctx.drawImage(sp.canvas, -sp.w * 0.5, -sp.h * 0.5, sp.w, sp.h);
        ctx.restore();
      }
    }
    ctx.restore();

    // Micro flashes brancos de impacto (Hit Flashes)
    if (hitFlashes.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const sp = PROJ_SPRITES.hit_flash;
      for (let i = 0; i < hitFlashes.length; i++) {
        const hf = hitFlashes[i];
        const prog = clamp(hf.life / hf.maxLife, 0, 1);
        const s = hf.scale * (0.65 + 0.5 * prog);
        ctx.globalAlpha = prog;
        ctx.drawImage(sp.canvas, hf.x - sp.w * 0.5 * s, hf.y - sp.h * 0.5 * s, sp.w * s, sp.h * s);
      }
      ctx.restore();
    }

    // Particles & Directional Hit Sparks
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      if (p.streak) {
        const sp = Math.hypot(p.vx, p.vy) || 1;
        const ux = p.vx / sp;
        const uy = p.vy / sp;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * (0.45 + 0.55 * alpha);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - ux * p.len * alpha, p.y - uy * p.len * alpha);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Floating texts
    for (const ft of floatTexts) {
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.font = "900 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // Screen flash
    if (flashAlpha > 0) {
      ctx.fillStyle = flashColor;
      ctx.globalAlpha = flashAlpha;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    // Hyperspace sector transition fade
    if (transitionFade > 0.005) {
      ctx.save();
      ctx.globalAlpha = transitionFade;
      const gFade = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.45, H * 0.75);
      gFade.addColorStop(0, "#19123a");
      gFade.addColorStop(1, "#05030d");
      ctx.fillStyle = gFade;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    ctx.restore();
  }

  // ==================== INPUT EVENTS ====================
  function onPointerDown(ev) {
    if (state !== "playing") return;
    window.sfx.unlock();
    pointerActive = true;
    pointerId = ev.pointerId;
    lastPX = ev.clientX;
    lastPY = ev.clientY;
  }

  function onPointerMove(ev) {
    if (!pointerActive || ev.pointerId !== pointerId || state !== "playing" || !player || isPlayerControlLocked()) return;
    const dx = ev.clientX - lastPX;
    const dy = ev.clientY - lastPY;
    lastPX = ev.clientX;
    lastPY = ev.clientY;
    player.x = clamp(player.x + dx * 1.12, 24, W - 24);
    player.y = clamp(player.y + dy * 1.12, 78, H - 34);
    player.tilt = clamp(dx * 0.04, -0.45, 0.45);
  }

  function onPointerUp(ev) {
    if (ev.pointerId === pointerId) {
      pointerActive = false;
      pointerId = null;
    }
  }

  canvas.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);

  window.addEventListener("keydown", (ev) => {
    keys[ev.code] = true;
    if (ev.code === "Space" && state === "playing") {
      ev.preventDefault();
      triggerBomb();
    }
    if ((ev.code === "KeyP" || ev.code === "Escape") && (state === "playing" || state === "paused")) {
      togglePause();
    }
  });
  window.addEventListener("keyup", (ev) => {
    keys[ev.code] = false;
  });

  // Buttons
  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseActiveMusic();
      pauseScreen.classList.remove("hidden");
    } else if (state === "paused") {
      state = "playing";
      resumeActiveMusic();
      pauseScreen.classList.add("hidden");
    }
  }

  // Ship selector in menu
  document.querySelectorAll(".ship-option").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedShip = btn.dataset.ship || "blue";
      document.querySelectorAll(".ship-option").forEach((other) => {
        const active = other === btn;
        other.classList.toggle("selected", active);
        other.setAttribute("aria-pressed", active ? "true" : "false");
      });
    });
  });

  let startBurstActive = false;
  function handleStartClick() {
    if (startBurstActive || state !== "menu") return;
    startBurstActive = true;
    window.sfx.unlock();
    window.sfx.powerup();
    window.sfx.bomb();
    triggerStartButtonBurst();

    // Aguarda os fogos/faíscas brilharem antes do fade para a Fase 1
    setTimeout(() => {
      menuScreen.classList.add("launching");
    }, 340);
    setTimeout(() => {
      startBurstActive = false;
      startNewGame();
    }, 640);
  }

  document.getElementById("btn-play").addEventListener("click", handleStartClick);
  document.getElementById("btn-resume").addEventListener("click", togglePause);
  document.getElementById("btn-restart-pause").addEventListener("click", retryCurrentStage);
  document.getElementById("btn-menu-pause").addEventListener("click", () => {
    state = "menu";
    playTrack("menu", false);
    pauseScreen.classList.add("hidden");
    hudEl.classList.add("hidden");
    bombBtn.classList.add("hidden");
    bannerEl.classList.add("hidden");
    menuScreen.classList.remove("launching");
    menuScreen.classList.remove("hidden");
  });
  document.getElementById("btn-retry-stage").addEventListener("click", retryCurrentStage);
  document.getElementById("btn-restart-all").addEventListener("click", startNewGame);
  document.getElementById("btn-play-again").addEventListener("click", startNewGame);

  pauseBtn.addEventListener("click", togglePause);
  bombBtn.addEventListener("click", triggerBomb);
  muteBtn.addEventListener("click", () => {
    const muted = window.sfx.toggleMute();
    syncMusicMute(muted);
    muteIcon.textContent = muted ? "🔇" : "🔊";
  });

  // ==================== UNIFIED MP3 MUSIC MANAGER (5s LOOP FADE) ====================
  // Volumes das fases 20% mais baixos (0.56; Boss 1 intenso 0.72; Menu 0.52).
  // Fade-out nos 5 segundos finais e fade-in nos 5 segundos iniciais de cada loop.
  const MUSIC_ELS = {
    menu: document.getElementById("menu-music"),
    stage1: document.getElementById("stage1-music"),
    boss1: document.getElementById("boss1-music"),
    stage2: document.getElementById("stage2-music"),
    boss2: document.getElementById("boss2-music"),
    stage3: document.getElementById("stage3-music"),
    boss3: document.getElementById("boss3-music"),
    stage4: document.getElementById("stage4-music"),
    boss4: document.getElementById("boss4-music"),
    stage5: document.getElementById("stage5-music"),
    boss5: document.getElementById("boss5-music"),
  };
  const FADE_SECONDS = 5.0;
  let activeTrackKey = null;
  let activeTrackBaseVol = 0.38;
  let activeTrackHasLooped = false;
  let activeTrackSawEnd = false;

  function syncMusicMute(muted) {
    Object.values(MUSIC_ELS).forEach((el) => {
      if (el) el.muted = muted;
    });
  }

  function stopAllMusic() {
    Object.values(MUSIC_ELS).forEach((el) => {
      if (!el) return;
      el.pause();
      try { el.currentTime = 0; } catch (_) {}
      el.playbackRate = 1.0;
    });
    activeTrackKey = null;
    activeTrackHasLooped = false;
    activeTrackSawEnd = false;
  }

  function pauseActiveMusic() {
    if (!activeTrackKey) return;
    const el = MUSIC_ELS[activeTrackKey];
    if (el) el.pause();
  }

  function resumeActiveMusic() {
    if (!activeTrackKey) return;
    const el = MUSIC_ELS[activeTrackKey];
    if (el && el.paused) {
      el.muted = window.sfx.muted;
      el.play().catch(() => {});
    }
  }

  function playTrack(key) {
    const el = MUSIC_ELS[key];
    if (!el) return;
    try {
      // Se trocou de música, para a anterior
      if (activeTrackKey && activeTrackKey !== key) {
        const prev = MUSIC_ELS[activeTrackKey];
        if (prev) {
          prev.pause();
          try { prev.currentTime = 0; } catch (_) {}
          prev.playbackRate = 1.0;
        }
      }
      const isNewTrack = activeTrackKey !== key;
      activeTrackKey = key;
      el.loop = true;
      el.muted = window.sfx.muted;
      el.playbackRate = 1.0;

      // Mixagem com a trilha sonora em destaque e os efeitos sonoros equilibrados abaixo dela
      const TRACK_VOLS = {
        menu: 0.56,
        stage1: 0.52,
        boss1: 0.58,
        stage2: 0.52,
        boss2: 0.58,
        stage3: 0.52,
        boss3: 0.58,
        stage4: 0.68,
        boss4: 0.75,
        stage5: 0.72,
        boss5: 0.80,
      };
      activeTrackBaseVol = TRACK_VOLS[key] ?? 0.52;

      if (isNewTrack) {
        activeTrackHasLooped = false;
        activeTrackSawEnd = false;
      }

      if (el.paused) {
        // Começa imediatamente na altura ideal (sem fade-in na primeira reprodução!)
        el.volume = activeTrackBaseVol;
        el.play().catch(() => {});
      }
    } catch (_) {
      // Nunca trava o gameplay por erro de áudio
    }
  }

  // Fases e Bosses: começam em 0:00 e, faltando 3s para o fim, voltam para a metade (loop infinito!).
  // Menu: mantém loop padrão com fade de 5s no final.
  function updateMusicFade() {
    if (!activeTrackKey) return;
    const el = MUSIC_ELS[activeTrackKey];
    if (!el || el.paused) return;

    const dur = el.duration;
    const cur = el.currentTime || 0;
    let factor = 1.0;

    if (activeTrackKey !== "menu") {
      if (Number.isFinite(dur) && dur > 10) {
        const remaining = dur - cur;
        const lateStages = activeTrackKey === "stage4" || activeTrackKey === "boss4" || activeTrackKey === "stage5" || activeTrackKey === "boss5";
        const loopPoint = lateStages ? 0.65 : 0.5;
        // Faltando <= 3s para terminar, volta para a metade (50%) ou mais pro final (65% nas fases/bosses 4 e 5)
        if (remaining <= 3.0) {
          el.currentTime = Math.min(dur - 4.0, dur * loopPoint);
        } else if (remaining < 3.6) {
          // Micro suavização de 0.6s antes do salto para evitar clique
          factor = clamp((remaining - 3.0) / 0.6, 0.25, 1.0);
        }
      }
      el.volume = clamp(activeTrackBaseVol * factor, 0, 1);
      return;
    }

    // Menu: comportamento original
    if (Number.isFinite(dur) && dur > FADE_SECONDS * 2) {
      const remaining = dur - cur;
      if (remaining < FADE_SECONDS) {
        activeTrackSawEnd = true;
        factor = clamp(remaining / FADE_SECONDS, 0.08, 1.0);
      } else if (cur < FADE_SECONDS) {
        if (activeTrackSawEnd) {
          activeTrackHasLooped = true;
          activeTrackSawEnd = false;
        }
        if (activeTrackHasLooped) {
          factor = clamp(cur / FADE_SECONDS, 0.08, 1.0);
        }
      }
    }

    el.volume = clamp(activeTrackBaseVol * factor, 0, 1);
  }

  // ==================== MENU FX (PROPULSORES & ASAS) ====================
  const menuStageEl = document.getElementById("menu-stage");
  const menuBgImg = document.getElementById("menu-bg-img");
  const menuShipLayer = document.getElementById("menu-ship-layer");
  const menuShipImg = document.getElementById("menu-ship-img");
  const menuFxCanvas = document.getElementById("menu-fx-canvas");
  const menuFxCtx = menuFxCanvas ? menuFxCanvas.getContext("2d") : null;

  // Detecta opcionalmente camadas separadas assets/menu-bg.jpg + assets/menu-ship.png.
  if (menuShipLayer && menuShipImg && menuBgImg) {
    const probeShip = new Image();
    probeShip.onload = () => {
      menuShipImg.src = "assets/menu-ship.png";
      menuShipLayer.classList.add("separate-sprite");
      const probeBg = new Image();
      probeBg.onload = () => {
        menuBgImg.src = "assets/menu-bg.jpg";
      };
      probeBg.src = "assets/menu-bg.jpg";
    };
    probeShip.src = "assets/menu-ship.png";
  }

  // Inicia a música MP3 do menu automaticamente (e garante no 1º toque/clique se o navegador bloquear autoplay)
  function onFirstGestureForMenu() {
    if (state === "menu") playTrack("menu", false);
  }
  document.addEventListener("pointerdown", onFirstGestureForMenu, { once: true });
  document.addEventListener("keydown", onFirstGestureForMenu, { once: true });
  window.addEventListener("load", () => {
    if (state === "menu") playTrack("menu", false);
  });

  let menuW = 360;
  let menuH = 640;
  const menuSparks = [];
  const startBursts = [];
  const startWaves = [];

  function triggerStartButtonBurst() {
    const cx = menuW * 0.5;
    const cy = menuH * 0.835;
    const bw = menuW * 0.48;
    const bh = menuH * 0.085;

    // Ondas de choque atrás do botão START
    startWaves.push({ x: cx, y: cy, r: menuW * 0.14, maxR: menuW * 0.68, life: 0.55, maxLife: 0.55, color: "#ffbe3b" });
    startWaves.push({ x: cx, y: cy, r: menuW * 0.08, maxR: menuW * 0.56, life: 0.45, maxLife: 0.45, color: "#2cf6ff" });

    // Fogos e faíscas explodindo das bordas do botão START
    const palette = ["#ffffff", "#ffe28a", "#ff9b2e", "#ff4d24", "#46f0ff", "#2cf6ff"];
    for (let i = 0; i < 95; i++) {
      const ang = rand(0, Math.PI * 2);
      const edgeX = cx + Math.cos(ang) * (bw * 0.5 * rand(0.75, 1.05));
      const edgeY = cy + Math.sin(ang) * (bh * 0.5 * rand(0.7, 1.05));
      const speed = rand(120, 420) * (menuW / 360);
      startBursts.push({
        x: edgeX,
        y: edgeY,
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed - rand(20, 80),
        len: rand(8, 22) * (menuW / 360),
        size: rand(1.8, 4.2) * (menuW / 360),
        life: rand(0.35, 0.72),
        maxLife: 0.72,
        color: palette[Math.floor(Math.random() * palette.length)],
      });
    }
  }

  function resizeMenuFx() {
    if (!menuStageEl || !menuFxCanvas || !menuFxCtx) return;
    const rect = menuStageEl.getBoundingClientRect();
    menuW = Math.max(180, Math.floor(rect.width));
    menuH = Math.max(320, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    menuFxCanvas.width = Math.floor(menuW * dpr);
    menuFxCanvas.height = Math.floor(menuH * dpr);
    menuFxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resizeMenuFx);
  resizeMenuFx();

  // Coordenadas exatas medidas na grade da arte 1125x2000 (em fração 0..1)
  const MENU_THRUSTERS = [
    { x: 0.280, y: 0.583, tx: 0.055, ty: 0.710, scale: 1.0 },   // propulsor principal esquerdo
    { x: 0.452, y: 0.633, tx: 0.235, ty: 0.760, scale: 1.08 },  // propulsor principal direito
  ];
  const MENU_AUX_JETS = [
    { x: 0.182, y: 0.520, tx: 0.095, ty: 0.570 }, // jato auxiliar asa esquerda
    { x: 0.773, y: 0.688, tx: 0.715, ty: 0.728 }, // jato auxiliar asa direita
  ];
  const MENU_WING_LEDS = [
    { x: 0.065, y: 0.508 }, // ponta da asa esquerda
    { x: 0.820, y: 0.735 }, // ponta da asa direita
  ];

  // Fogo/plasma integrado exatamente sobre o rastro original da imagem
  function drawIntegratedThruster(th, phase) {
    const sx = th.x * menuW;
    const sy = th.y * menuH;
    const ex = th.tx * menuW;
    const ey = th.ty * menuH;
    const dx = ex - sx;
    const dy = ey - sy;
    const baseLen = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);

    const pulse = 0.82 + 0.18 * Math.sin(time * 22 + phase) + 0.08 * Math.sin(time * 39 + phase * 1.4);
    const len = baseLen * (0.94 + 0.12 * pulse);
    const wid = menuW * 0.026 * th.scale * (0.9 + 0.14 * pulse);

    // 1) Halo atmosférico suave iluminando a nebulosa do fundo ao redor do jato
    const bgGlowX = sx + dx * 0.38;
    const bgGlowY = sy + dy * 0.38;
    const bgRad = baseLen * 0.58 * (0.92 + 0.1 * pulse);
    const bgGrad = menuFxCtx.createRadialGradient(bgGlowX, bgGlowY, 2, bgGlowX, bgGlowY, bgRad);
    bgGrad.addColorStop(0, `rgba(255, 165, 65, ${0.22 * pulse})`);
    bgGrad.addColorStop(0.45, `rgba(44, 215, 255, ${0.14 * pulse})`);
    bgGrad.addColorStop(1, "transparent");
    menuFxCtx.fillStyle = bgGrad;
    menuFxCtx.beginPath();
    menuFxCtx.arc(bgGlowX, bgGlowY, bgRad, 0, Math.PI * 2);
    menuFxCtx.fill();

    menuFxCtx.save();
    menuFxCtx.translate(sx, sy);
    menuFxCtx.rotate(angle);

    // 2) Língua externa de plasma ciano/laranja mesclando com o rastro pintado
    const outerG = menuFxCtx.createLinearGradient(0, 0, len, 0);
    outerG.addColorStop(0, `rgba(120, 245, 255, ${0.52 * pulse})`);
    outerG.addColorStop(0.28, `rgba(255, 165, 60, ${0.46 * pulse})`);
    outerG.addColorStop(0.65, `rgba(55, 195, 255, ${0.22 * pulse})`);
    outerG.addColorStop(1, "rgba(0, 0, 0, 0)");
    menuFxCtx.fillStyle = outerG;
    menuFxCtx.beginPath();
    menuFxCtx.moveTo(0, -wid * 1.15);
    menuFxCtx.quadraticCurveTo(len * 0.32, -wid * 0.72, len, 0);
    menuFxCtx.quadraticCurveTo(len * 0.32, wid * 0.72, 0, wid * 1.15);
    menuFxCtx.closePath();
    menuFxCtx.fill();

    // 3) Onda de calor pulsante viajando do bocal para o fundo
    const wavePos = ((time * 1.65 + phase * 0.27) % 1);
    const wx = len * (0.08 + wavePos * 0.62);
    const wRad = wid * (1.25 - wavePos * 0.55);
    const wGrad = menuFxCtx.createRadialGradient(wx, 0, 0, wx, 0, wRad * 1.6);
    wGrad.addColorStop(0, `rgba(255, 230, 150, ${(1 - wavePos) * 0.52})`);
    wGrad.addColorStop(0.5, `rgba(255, 120, 35, ${(1 - wavePos) * 0.28})`);
    wGrad.addColorStop(1, "transparent");
    menuFxCtx.fillStyle = wGrad;
    menuFxCtx.beginPath();
    menuFxCtx.ellipse(wx, 0, wRad * 1.8, wRad * 0.75, 0, 0, Math.PI * 2);
    menuFxCtx.fill();

    // 4) Brilho branco/ciano incandescente encaixado exatamente dentro da boca do propulsor
    const coreG = menuFxCtx.createRadialGradient(0, 0, 0, 0, 0, wid * 1.15);
    coreG.addColorStop(0, `rgba(255, 255, 255, ${0.78 * pulse})`);
    coreG.addColorStop(0.45, `rgba(110, 248, 255, ${0.46 * pulse})`);
    coreG.addColorStop(1, "transparent");
    menuFxCtx.fillStyle = coreG;
    menuFxCtx.beginPath();
    menuFxCtx.ellipse(0, 0, wid * 1.15, wid * 1.3, 0, 0, Math.PI * 2);
    menuFxCtx.fill();

    menuFxCtx.restore();

    // 5) Faíscas finas (riscos alongados) voando na direção exata do jato
    if (Math.random() < 0.72) {
      const sp = rand(150, 290) * (baseLen / 160);
      const spread = (Math.random() - 0.5) * 0.14;
      const a = angle + spread;
      const sideOff = (Math.random() - 0.5) * wid * 0.9;
      menuSparks.push({
        x: sx + Math.cos(angle + Math.PI / 2) * sideOff,
        y: sy + Math.sin(angle + Math.PI / 2) * sideOff,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        len: rand(7, 16) * (menuW / 360),
        life: rand(0.28, 0.58),
        maxLife: 0.58,
        color: Math.random() < 0.45 ? "#9ef9ff" : "#ffbe5c",
      });
    }
  }

  function updateAndDrawMenuFx(dt) {
    if (!menuFxCtx || state !== "menu") return;
    const rect = menuStageEl.getBoundingClientRect();
    if (Math.abs(rect.width - menuW) > 2 || Math.abs(rect.height - menuH) > 2) {
      resizeMenuFx();
    }

    menuFxCtx.clearRect(0, 0, menuW, menuH);
    menuFxCtx.save();
    menuFxCtx.globalCompositeOperation = "lighter";

    // Propulsores principais perfeitamente alinhados com a arte
    for (let i = 0; i < MENU_THRUSTERS.length; i++) {
      drawIntegratedThruster(MENU_THRUSTERS[i], i * 1.9);
    }

    // Jatos auxiliares das asas (sutis)
    for (let i = 0; i < MENU_AUX_JETS.length; i++) {
      const aj = MENU_AUX_JETS[i];
      const sx = aj.x * menuW;
      const sy = aj.y * menuH;
      const p = 0.55 + 0.45 * Math.sin(time * 18 + i * 2.5);
      const r = menuW * 0.022 * p;
      const g = menuFxCtx.createRadialGradient(sx, sy, 0, sx, sy, r);
      g.addColorStop(0, `rgba(255, 225, 160, ${0.65 * p})`);
      g.addColorStop(0.5, `rgba(255, 120, 40, ${0.35 * p})`);
      g.addColorStop(1, "transparent");
      menuFxCtx.fillStyle = g;
      menuFxCtx.beginPath();
      menuFxCtx.arc(sx, sy, r, 0, Math.PI * 2);
      menuFxCtx.fill();
    }

    // LEDs ciano pulsantes nas pontas das asas
    for (let i = 0; i < MENU_WING_LEDS.length; i++) {
      const wl = MENU_WING_LEDS[i];
      const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.85 + i * 0.9));
      const wx = wl.x * menuW;
      const wy = wl.y * menuH;
      const wr = menuW * 0.044 * (0.85 + pulse * 0.35);
      const g = menuFxCtx.createRadialGradient(wx, wy, 0, wx, wy, wr);
      g.addColorStop(0, `rgba(215, 255, 255, ${0.82 * pulse})`);
      g.addColorStop(0.35, `rgba(44, 246, 255, ${0.48 * pulse})`);
      g.addColorStop(1, "transparent");
      menuFxCtx.fillStyle = g;
      menuFxCtx.beginPath();
      menuFxCtx.arc(wx, wy, wr, 0, Math.PI * 2);
      menuFxCtx.fill();
    }

    // Faíscas alongadas seguindo o fluxo dos jatos
    for (let i = menuSparks.length - 1; i >= 0; i--) {
      const p = menuSparks[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) {
        menuSparks.splice(i, 1);
        continue;
      }
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      const sp = Math.hypot(p.vx, p.vy) || 1;
      const ux = p.vx / sp;
      const uy = p.vy / sp;
      menuFxCtx.globalAlpha = alpha * 0.85;
      menuFxCtx.strokeStyle = p.color;
      menuFxCtx.lineWidth = 1.6 * (0.4 + alpha * 0.6);
      menuFxCtx.lineCap = "round";
      menuFxCtx.beginPath();
      menuFxCtx.moveTo(p.x, p.y);
      menuFxCtx.lineTo(p.x - ux * p.len * alpha, p.y - uy * p.len * alpha);
      menuFxCtx.stroke();
    }

    // Ondas de choque e fogos/faíscas ao clicar em START
    for (let i = startWaves.length - 1; i >= 0; i--) {
      const wv = startWaves[i];
      wv.life -= dt;
      if (wv.life <= 0) {
        startWaves.splice(i, 1);
        continue;
      }
      const prog = 1 - wv.life / wv.maxLife;
      const rad = wv.r + (wv.maxR - wv.r) * (1 - Math.pow(1 - prog, 3));
      menuFxCtx.globalAlpha = (1 - prog) * 0.85;
      menuFxCtx.strokeStyle = wv.color;
      menuFxCtx.lineWidth = 4 * (1 - prog) + 1;
      menuFxCtx.beginPath();
      menuFxCtx.ellipse(wv.x, wv.y, rad, rad * 0.36, 0, 0, Math.PI * 2);
      menuFxCtx.stroke();
    }

    for (let i = startBursts.length - 1; i >= 0; i--) {
      const sb = startBursts[i];
      sb.x += sb.vx * dt;
      sb.y += sb.vy * dt;
      sb.vx *= 0.94;
      sb.vy = sb.vy * 0.94 + 140 * dt;
      sb.life -= dt;
      if (sb.life <= 0) {
        startBursts.splice(i, 1);
        continue;
      }
      const alpha = clamp(sb.life / sb.maxLife, 0, 1);
      const sp = Math.hypot(sb.vx, sb.vy) || 1;
      const ux = sb.vx / sp;
      const uy = sb.vy / sp;
      menuFxCtx.globalAlpha = alpha;
      menuFxCtx.strokeStyle = sb.color;
      menuFxCtx.lineWidth = sb.size * (0.45 + alpha * 0.55);
      menuFxCtx.lineCap = "round";
      menuFxCtx.beginPath();
      menuFxCtx.moveTo(sb.x, sb.y);
      menuFxCtx.lineTo(sb.x - ux * sb.len * alpha, sb.y - uy * sb.len * alpha);
      menuFxCtx.stroke();

      menuFxCtx.fillStyle = "#ffffff";
      menuFxCtx.beginPath();
      menuFxCtx.arc(sb.x, sb.y, sb.size * 0.45 * alpha, 0, Math.PI * 2);
      menuFxCtx.fill();
    }

    menuFxCtx.restore();
  }

  // ==================== MAIN LOOP ====================
  resize();
  initStars();
  player = createPlayer(1);

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    update(dt);
    render();
    updateAndDrawMenuFx(dt);
    updateMusicFade();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
