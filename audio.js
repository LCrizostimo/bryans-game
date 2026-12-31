/**
 * ============================================================================
 * AUDIO MANAGER — ARCADE SCI-FI SFX ENGINE (Web Audio API + Hybrid MP3 Loader)
 * ============================================================================
 * Arquitetura estilo Sky Force / Galaxy Attack:
 *  1. Master Bus: Input -> Soft Saturation (WaveShaper) -> Punch Compressor -> Out
 *  2. Aux FX Bus: Space Reverb (Convolver IR sintético) + Stereo Echo Delay
 *  3. Síntese em Camadas (Layering) para cada efeito com polifonia total
 *  4. Naturalidade: variação aleatória de pitch (±6% a ±10%) e micro-volume
 *  5. Suporte híbrido automático a MP3 em `assets/sfx/<nome>.mp3`:
 *     - Se o arquivo existir, toca o MP3 polifônico com pitch aleatório;
 *     - Se não existir, usa automaticamente o sintetizador em camadas.
 */

const SFX_CATALOG = {
  shoot: "assets/sfx/shoot.mp3",
  hit: "assets/sfx/hit.mp3",
  enemy_explode: "assets/sfx/enemy_explode.mp3",
  boss_explode: "assets/sfx/boss_explode.mp3",
  powerup: "assets/sfx/powerup.mp3",
  boss_warning: "assets/sfx/boss_warning.mp3",
  bomb: "assets/sfx/bomb.mp3",
  player_hit: "assets/sfx/player_hit.mp3",
  shield_hit: "assets/sfx/shield_hit.mp3",
  stage_clear: "assets/sfx/stage_clear.mp3",
  victory: "assets/sfx/victory.mp3",
};

class AudioManager {
  constructor() {
    this.ctx = null;
    this.busIn = null;
    this.saturator = null;
    this.compressor = null;
    this.masterGain = null;
    this.reverbSend = null;
    this.delaySend = null;

    this.whiteNoiseBuf = null;
    this.brownNoiseBuf = null;

    this.muted = false;
    this.sfxMasterVol = 0.52; // Equilíbrio: música em destaque (~65-72%), SFX nítidos sem abafar a trilha
    this.lastShotMs = 0;
    this.lastHitMs = 0;

    // Cache híbrido de samples MP3 opcionais em assets/sfx/
    this.samples = {};
    this._probedSamples = false;
  }

  // ==================== INICIALIZAÇÃO & MASTER BUS ====================
  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this._buildMasterBus();
        this._buildNoiseBuffers();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    if (!this._probedSamples) {
      this._probedSamples = true;
      this._probeOptionalMp3s();
      this._preloadStartVoice();
    }
  }

  _buildMasterBus() {
    const ctx = this.ctx;

    // Entrada do barramento de SFX
    this.busIn = ctx.createGain();
    this.busIn.gain.value = 0.78;

    // Compressor de punch arcade (segura picos quando dezenas de sons tocam juntos)
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -14;
    this.compressor.knee.value = 12;
    this.compressor.ratio.value = 4.5;
    this.compressor.attack.value = 0.002;
    this.compressor.release.value = 0.14;

    // Ganho final pós-masterização
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : this.sfxMasterVol;

    // Saturação suave opcional (oversample "none" para leveza no mobile)
    try {
      this.saturator = ctx.createWaveShaper();
      this.saturator.curve = this._makeSoftClipCurve(1.35);
      this.saturator.oversample = "none";
      this.busIn.connect(this.saturator);
      this.saturator.connect(this.compressor);
    } catch (_) {
      this.busIn.connect(this.compressor);
    }
    this.compressor.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    // Auxiliares opcionais (Reverb e Delay) com fallback seguro
    try {
      this.reverbSend = ctx.createConvolver();
      this.reverbSend.buffer = this._makeImpulseResponse(0.85, 2.8);
      const reverbGain = ctx.createGain();
      reverbGain.gain.value = 0.32;
      this.reverbSend.connect(reverbGain);
      reverbGain.connect(this.busIn);
    } catch (_) {
      this.reverbSend = null;
    }

    try {
      this.delaySend = ctx.createGain();
      this.delaySend.gain.value = 1.0;
      const delayNode = ctx.createDelay(0.5);
      delayNode.delayTime.value = 0.115;
      const fbGain = ctx.createGain();
      fbGain.gain.value = 0.28;
      const fbFilter = ctx.createBiquadFilter();
      fbFilter.type = "lowpass";
      fbFilter.frequency.value = 2600;
      const delayWet = ctx.createGain();
      delayWet.gain.value = 0.3;

      this.delaySend.connect(delayNode);
      delayNode.connect(fbFilter);
      fbFilter.connect(fbGain);
      fbGain.connect(delayNode);
      delayNode.connect(delayWet);
      delayWet.connect(this.busIn);
    } catch (_) {
      this.delaySend = null;
    }
  }

  _makeSoftClipCurve(drive = 1.4) {
    const n = 2048;
    const curve = new Float32Array(n);
    const norm = Math.tanh(drive);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / (n - 1) - 1;
      curve[i] = Math.tanh(x * drive) / norm;
    }
    return curve;
  }

  _makeImpulseResponse(seconds = 1.3, decay = 2.5) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const ir = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return ir;
  }

  _buildNoiseBuffers() {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * 1.5); // 1.5s cobre até explosões longas de Boss

    // Ruído branco (ataques, plasma, faíscas)
    this.whiteNoiseBuf = this.ctx.createBuffer(1, len, rate);
    const white = this.whiteNoiseBuf.getChannelData(0);

    // Ruído marrom/grave (rumble encorpado de explosões)
    this.brownNoiseBuf = this.ctx.createBuffer(1, len, rate);
    const brown = this.brownNoiseBuf.getChannelData(0);
    let lastOut = 0;

    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      white[i] = w;
      lastOut = (lastOut + 0.045 * w) / 1.045;
      brown[i] = Math.max(-1, Math.min(1, lastOut * 3.2));
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.sfxMasterVol, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  // ==================== ARQUITETURA HÍBRIDA DE MP3 (assets/sfx/) ====================
  _probeOptionalMp3s() {
    const isHttp = window.location.protocol === "http:" || window.location.protocol === "https:";
    const overrides = (window.GAME_CONFIG && window.GAME_CONFIG.sfxFiles) || {};

    Object.keys(SFX_CATALOG).forEach((key) => {
      const url = overrides[key] || SFX_CATALOG[key];
      if (!url) return;

      if (isHttp && this.ctx) {
        // Em servidor HTTP/HTTPS: decodifica em AudioBuffer para passar direto pelo Master Bus Web Audio
        fetch(url)
          .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject()))
          .then((buf) => this.ctx.decodeAudioData(buf))
          .then((audioBuf) => {
            this.samples[key] = { kind: "buffer", buffer: audioBuf };
          })
          .catch(() => {});
      } else {
        // Em file:// (local): usa HTMLAudioElement clonável com pitch variável sem bloqueio de CORS
        const probe = new Audio();
        probe.preload = "auto";
        probe.oncanplaythrough = () => {
          probe.oncanplaythrough = null;
          this.samples[key] = { kind: "element", template: probe, url };
        };
        probe.onerror = () => {
          // Arquivo ainda não colocado em assets/sfx/ -> usa sintetizador em camadas como fallback
        };
        probe.src = url;
      }
    });
  }

  _tryPlaySample(key, pitchSpread = 0.08, volume = 0.85) {
    const entry = this.samples[key];
    if (!entry) return false;
    if (this.muted) return true;

    const rate = this._jitter(pitchSpread);
    const vol = Math.max(0, Math.min(1, volume * this._jitter(0.08)));

    if (entry.kind === "buffer" && this.ctx && this.busIn) {
      const src = this.ctx.createBufferSource();
      src.buffer = entry.buffer;
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      g.gain.value = vol;
      src.connect(g);
      g.connect(this.busIn);
      src.start(this.ctx.currentTime);
      return true;
    }

    if (entry.kind === "element") {
      try {
        const node = entry.template.cloneNode();
        if ("preservesPitch" in node) node.preservesPitch = false;
        else if ("webkitPreservesPitch" in node) node.webkitPreservesPitch = false;
        node.playbackRate = rate;
        node.volume = Math.max(0, Math.min(1, vol * this.sfxMasterVol));
        node.play().catch(() => {});
        return true;
      } catch (_) {
        return false;
      }
    }
    return false;
  }

  // ==================== HELPERS DE VARIAÇÃO ORGÂNICA ====================
  _jitter(amount = 0.08) {
    return 1 + (Math.random() * 2 - 1) * amount;
  }

  _ready() {
    if (this.muted) return false;
    if (!this.ctx) this.unlock();
    if (!this.ctx || !this.busIn) return false;
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  // ==================== 1. TIRO DO JOGADOR (3 CAMADAS + EVOLUÇÃO) ====================
  shoot(level = 1, overdrive = false) {
    const nowMs = performance.now();
    if (nowMs - this.lastShotMs < 55) return; // Limite mínimo de 55ms para não saturar no Android
    this.lastShotMs = nowMs;

    if (this._tryPlaySample("shoot", 0.08, 0.85)) return;
    if (!this._ready()) return;

    try {
      const ctx = this.ctx;
      const t0 = ctx.currentTime;
      const pitch = this._jitter(0.075); // ±7.5% pitch aleatório
      const volVar = this._jitter(0.08);
      const dur = 0.095 + level * 0.006;

      const voice = ctx.createGain();
      const baseLevel = (0.276 + level * 0.021 + (overdrive ? 0.029 : 0)) * volVar;
      voice.gain.setValueAtTime(baseLevel, t0);
      voice.gain.exponentialRampToValueAtTime(0.001, t0 + dur + 0.02);
      voice.connect(this.busIn);

    // CAMADA 1: Transiente agudo curtíssimo (clique mecânico/energético de ataque ~14ms)
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = "triangle";
    clickOsc.frequency.setValueAtTime((overdrive ? 3400 : 2700) * pitch, t0);
    clickOsc.frequency.exponentialRampToValueAtTime(240, t0 + 0.015);
    clickGain.gain.setValueAtTime(0.65, t0);
    clickGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.016);
    clickOsc.connect(clickGain);
    clickGain.connect(voice);
    clickOsc.start(t0);
    clickOsc.stop(t0 + 0.018);

    // CAMADA 2: Oscilador Sawtooth com filtro Low-Pass fechando rápido (1800Hz -> 250Hz em ~90ms)
    const saw = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const sawGain = ctx.createGain();
    saw.type = "sawtooth";
    const startF = (overdrive ? 920 : 720 + level * 55) * pitch;
    saw.frequency.setValueAtTime(startF, t0);
    saw.frequency.exponentialRampToValueAtTime(Math.max(95, 145 * pitch), t0 + 0.092);

    lp.type = "lowpass";
    lp.frequency.setValueAtTime((overdrive ? 2350 : 1850 + level * 90) * pitch, t0);
    lp.frequency.exponentialRampToValueAtTime(250, t0 + 0.092);
    lp.Q.value = 3.0;

    sawGain.gain.setValueAtTime(0.82, t0);
    sawGain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    saw.connect(lp);
    lp.connect(sawGain);
    sawGain.connect(voice);
    saw.start(t0);
    saw.stop(t0 + dur + 0.01);

    // Dobra harmônica levemente desafinada em armas Lv.3+ para textura mais larga de plasma
    if (level >= 3 || overdrive) {
      const saw2 = ctx.createOscillator();
      saw2.type = "sawtooth";
      saw2.frequency.setValueAtTime(startF * 1.018, t0);
      saw2.frequency.exponentialRampToValueAtTime(Math.max(98, 150 * pitch), t0 + 0.092);
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.38, t0);
      g2.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      saw2.connect(g2);
      g2.connect(lp);
      saw2.start(t0);
      saw2.stop(t0 + dur + 0.01);
    }

    // CAMADA 3: Sub-Punch grave curto (peso físico no peito ~72ms)
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(210 * pitch, t0);
    sub.frequency.exponentialRampToValueAtTime(56, t0 + 0.072);
    subGain.gain.setValueAtTime(0.62 + level * 0.04, t0);
    subGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.076);
    sub.connect(subGain);
    subGain.connect(voice);
    sub.start(t0);
    sub.stop(t0 + 0.08);
    } catch (_) {
      // Fallback silencioso para nunca travar o loop de tiro no mobile
    }
  }

  // ==================== 2. IMPACTO METÁLICO EM BLINDAGEM ====================
  hit(heavyArmor = false) {
    const nowMs = performance.now();
    if (nowMs - this.lastHitMs < 30) return;
    this.lastHitMs = nowMs;

    if (this._tryPlaySample("hit", 0.1, 0.55)) return;
    if (!this._ready()) return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const pitch = this._jitter(0.1); // ±10% pitch para rajadas rápidas soarem orgânicas
    const vol = (heavyArmor ? 0.20 : 0.16) * this._jitter(0.09);

    const out = ctx.createGain();
    out.gain.setValueAtTime(vol, t0);
    out.gain.exponentialRampToValueAtTime(0.001, t0 + 0.065);
    out.connect(this.busIn);

    // CAMADA 1: Ruído breve esculpido por filtro Band-Pass ressonante (estalo na blindagem)
    if (this.whiteNoiseBuf) {
      const ns = ctx.createBufferSource();
      ns.buffer = this.whiteNoiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime((heavyArmor ? 1850 : 2350) * pitch, t0);
      bp.frequency.exponentialRampToValueAtTime(820 * pitch, t0 + 0.05);
      bp.Q.value = 5.2;

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.95, t0);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + 0.052);
      ns.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      ns.start(t0, Math.random() * 0.4, 0.06);
    }

    // CAMADA 2: Ressonância metálica curta (par inarmônico 1 : 1.47)
    const baseF = (heavyArmor ? 520 : 690) * pitch;
    [baseF, baseF * 1.47].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? "triangle" : "square";
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.42, t0 + 0.045);
      g.gain.setValueAtTime(idx === 0 ? 0.55 : 0.25, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.048);
      osc.connect(g);
      g.connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.05);
    });
  }

  // ==================== 3. EXPLOSÃO DE INIMIGO COMUM (2 CAMADAS + CRACK) ====================
  enemyExplode(big = false) {
    if (this._tryPlaySample("enemy_explode", 0.09, big ? 0.92 : 0.78)) return;
    if (!this._ready()) return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const pitch = this._jitter(0.09); // ±9% variação de pitch
    const dur = big ? 0.44 : 0.31;
    const masterVol = (big ? 0.76 : 0.58) * this._jitter(0.08);

    const voice = ctx.createGain();
    voice.gain.setValueAtTime(masterVol, t0);
    voice.gain.exponentialRampToValueAtTime(0.001, t0 + dur + 0.04);
    voice.connect(this.busIn);
    if (big && this.reverbSend) {
      const revTap = ctx.createGain();
      revTap.gain.value = 0.22;
      voice.connect(revTap);
      revTap.connect(this.reverbSend);
    }

    // CAMADA 1: Sub-grave senoidal profundo caindo de 140Hz para 35Hz
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime((big ? 150 : 140) * pitch, t0);
    sub.frequency.exponentialRampToValueAtTime(35, t0 + dur * 0.92);
    subG.gain.setValueAtTime(0.95, t0);
    subG.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    sub.connect(subG);
    subG.connect(voice);
    sub.start(t0);
    sub.stop(t0 + dur + 0.02);

    // Punch médio-grave inicial para dar corpo ao impacto da detonação
    const punch = ctx.createOscillator();
    const punchG = ctx.createGain();
    punch.type = "triangle";
    punch.frequency.setValueAtTime(240 * pitch, t0);
    punch.frequency.exponentialRampToValueAtTime(48, t0 + 0.11);
    punchG.gain.setValueAtTime(0.55, t0);
    punchG.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
    punch.connect(punchG);
    punchG.connect(voice);
    punch.start(t0);
    punch.stop(t0 + 0.13);

    // CAMADA 2: Ruído branco + Low-Pass fechando gradualmente (~300ms-440ms)
    const buf = big ? this.brownNoiseBuf || this.whiteNoiseBuf : this.whiteNoiseBuf;
    if (buf) {
      const ns = ctx.createBufferSource();
      ns.buffer = buf;
      ns.playbackRate.value = pitch;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime((big ? 2100 : 1750) * pitch, t0);
      lp.frequency.exponentialRampToValueAtTime(115, t0 + dur);
      lp.Q.value = 1.6;

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.9, t0);
      ng.gain.linearRampToValueAtTime(0.68, t0 + 0.03);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      ns.connect(lp);
      lp.connect(ng);
      ng.connect(voice);
      ns.start(t0, Math.random() * 0.3, dur + 0.05);
    }
  }

  // ==================== 4. EXPLOSÃO ÉPICA DE BOSS (~1.25s, 3 CAMADAS + REVERB) ====================
  bossExplode() {
    if (this._tryPlaySample("boss_explode", 0.06, 1.0)) return;
    if (!this._ready()) return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const pitch = this._jitter(0.06);
    const totalDur = 1.28;

    const bossBus = ctx.createGain();
    bossBus.gain.setValueAtTime(0.95, t0);
    bossBus.gain.exponentialRampToValueAtTime(0.001, t0 + totalDur + 0.35);
    bossBus.connect(this.busIn);

    // CAMADA 3 (Cauda de Reverberação espacial longa)
    if (this.reverbSend) {
      const revSendGain = ctx.createGain();
      revSendGain.gain.value = 0.72;
      bossBus.connect(revSendGain);
      revSendGain.connect(this.reverbSend);
    }

    // CAMADA 1: Sub-grave colossal sustentado (125Hz -> 26Hz ao longo de 1.2s)
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(125 * pitch, t0);
    sub.frequency.exponentialRampToValueAtTime(26, t0 + 1.18);
    subG.gain.setValueAtTime(1.0, t0);
    subG.gain.setValueAtTime(0.85, t0 + 0.35);
    subG.gain.exponentialRampToValueAtTime(0.001, t0 + 1.22);
    sub.connect(subG);
    subG.connect(bossBus);
    sub.start(t0);
    sub.stop(t0 + 1.25);

    // CAMADA 2: Múltiplas micro-detonações em sequência (rumble de reatores colapsando)
    const burstTimes = [0.0, 0.09, 0.2, 0.34, 0.49, 0.66, 0.82];
    burstTimes.forEach((offset, idx) => {
      const bt = t0 + offset;
      const isFinalBlast = idx === burstTimes.length - 1;
      const bDur = isFinalBlast ? 0.62 : 0.26;
      const bVol = isFinalBlast ? 0.95 : 0.52 + Math.random() * 0.22;
      const localPitch = pitch * (0.85 + Math.random() * 0.3);

      // Sub-kick de cada micro-detonação
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = idx % 2 === 0 ? "triangle" : "sawtooth";
      osc.frequency.setValueAtTime((isFinalBlast ? 165 : 195) * localPitch, bt);
      osc.frequency.exponentialRampToValueAtTime(34, bt + bDur * 0.85);
      og.gain.setValueAtTime(bVol * 0.65, bt);
      og.gain.exponentialRampToValueAtTime(0.001, bt + bDur);
      osc.connect(og);
      og.connect(bossBus);
      osc.start(bt);
      osc.stop(bt + bDur + 0.02);

      // Explosão de ruído filtrado de cada reator
      const nBuf = isFinalBlast ? this.whiteNoiseBuf : this.brownNoiseBuf || this.whiteNoiseBuf;
      if (nBuf) {
        const ns = ctx.createBufferSource();
        ns.buffer = nBuf;
        ns.playbackRate.value = localPitch;
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.setValueAtTime((isFinalBlast ? 2800 : 1500) * localPitch, bt);
        lp.frequency.exponentialRampToValueAtTime(95, bt + bDur);
        lp.Q.value = 1.9;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(bVol, bt);
        ng.gain.exponentialRampToValueAtTime(0.001, bt + bDur);
        ns.connect(lp);
        lp.connect(ng);
        ng.connect(bossBus);
        ns.start(bt, Math.random() * 0.5, bDur + 0.04);
      }
    });
  }

  // ==================== 5. COLETA DE POWER-UP (ARPEJO TRIANGLE + ECO) ====================
  powerup() {
    if (this._tryPlaySample("powerup", 0.04, 0.82)) return;
    if (!this._ready()) return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    // Arpejo maior brilhante ascendente (D5 -> F#5 -> A5) com micro-variação sutil
    const pitch = this._jitter(0.025);
    const notes = [587.33, 739.99, 987.77];

    const arpBus = ctx.createGain();
    arpBus.gain.value = 0.55;
    arpBus.connect(this.busIn);
    if (this.delaySend) {
      arpBus.connect(this.delaySend); // Eco cristalino espacial
    }

    notes.forEach((freq, i) => {
      const st = t0 + i * 0.058;
      const dur = i === 2 ? 0.24 : 0.13;

      // Fundamental Triangle
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq * pitch, st);
      osc.frequency.exponentialRampToValueAtTime(freq * pitch * 1.012, st + dur);

      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.68, st + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, st + dur);
      osc.connect(g);
      g.connect(arpBus);
      osc.start(st);
      osc.stop(st + dur + 0.02);

      // Brilho harmônico 1 oitava acima (shimmer)
      const shimmer = ctx.createOscillator();
      const sg = ctx.createGain();
      shimmer.type = "sine";
      shimmer.frequency.setValueAtTime(freq * 2 * pitch, st);
      sg.gain.setValueAtTime(0.001, st);
      sg.gain.linearRampToValueAtTime(0.24, st + 0.006);
      sg.gain.exponentialRampToValueAtTime(0.001, st + dur * 0.85);
      shimmer.connect(sg);
      sg.connect(arpBus);
      shimmer.start(st);
      shimmer.stop(st + dur);
    });
  }

  // ==================== 6. ALERTA DE BOSS (SIRENE SCI-FI GRAVE + LFO) ====================
  bossWarning() {
    if (this._tryPlaySample("boss_warning", 0.03, 0.9)) return;
    if (!this._ready()) return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const dur = 1.85;

    const sirenBus = ctx.createGain();
    sirenBus.gain.setValueAtTime(0.001, t0);
    sirenBus.gain.linearRampToValueAtTime(0.62, t0 + 0.08);
    sirenBus.gain.setValueAtTime(0.58, t0 + dur - 0.25);
    sirenBus.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    sirenBus.connect(this.busIn);
    if (this.reverbSend) {
      const rev = ctx.createGain();
      rev.gain.value = 0.35;
      sirenBus.connect(rev);
      rev.connect(this.reverbSend);
    }

    // Filtro Low-Pass dramático da sirene
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(720, t0);
    lp.Q.value = 4.2;
    lp.connect(sirenBus);

    // Dois osciladores graves desafinados (peso industrial sci-fi)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = "sawtooth";
    osc2.type = "sawtooth";
    osc1.frequency.setValueAtTime(145, t0);
    osc2.frequency.setValueAtTime(146.8, t0);

    // LFO modulando a frequência dos osciladores e o corte do filtro (3 ciclos de sirene tensa)
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.setValueAtTime(1.85, t0);

    const lfoToPitch = ctx.createGain();
    lfoToPitch.gain.value = 68; // varre ±68Hz ao redor de 145Hz

    const lfoToFilter = ctx.createGain();
    lfoToFilter.gain.value = 480; // abre e fecha o filtro em sincronia com a sirene

    lfo.connect(lfoToPitch);
    lfoToPitch.connect(osc1.frequency);
    lfoToPitch.connect(osc2.frequency);

    lfo.connect(lfoToFilter);
    lfoToFilter.connect(lp.frequency);

    osc1.connect(lp);
    osc2.connect(lp);

    lfo.start(t0);
    osc1.start(t0);
    osc2.start(t0);
    lfo.stop(t0 + dur);
    osc1.stop(t0 + dur);
    osc2.stop(t0 + dur);
  }

  // ==================== EFEITOS COMPLEMENTARES DE COMBATE ====================
  playerHit(shieldBlocked = false) {
    const sampleKey = shieldBlocked ? "shield_hit" : "player_hit";
    if (this._tryPlaySample(sampleKey, 0.07, 0.88)) return;
    if (!this._ready()) return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const pitch = this._jitter(0.07);

    if (shieldBlocked) {
      // Deflexão energética de campo de força (ressonância cristalina + sub-repulsão)
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.65, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.26);
      g.connect(this.busIn);
      if (this.delaySend) g.connect(this.delaySend);

      [880, 1320].forEach((f, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f * pitch, t0);
        osc.frequency.exponentialRampToValueAtTime(f * 0.36, t0 + 0.22);
        osc.connect(g);
        osc.start(t0);
        osc.stop(t0 + 0.24);
      });
    } else {
      // Impacto pesado no casco da nave do jogador
      this.enemyExplode(true);
    }
  }

  bomb() {
    if (this._tryPlaySample("bomb", 0.06, 0.95)) return;
    if (!this._ready()) return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const pitch = this._jitter(0.06);
    const dur = 0.72;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.88, t0);
    bus.gain.exponentialRampToValueAtTime(0.001, t0 + dur + 0.15);
    bus.connect(this.busIn);
    if (this.reverbSend) {
      const r = ctx.createGain();
      r.gain.value = 0.5;
      bus.connect(r);
      r.connect(this.reverbSend);
    }

    // Descarga EMP: queda eletromagnética aguda + sub-drop profundo + onda de choque filtrada
    const emp = ctx.createOscillator();
    const empG = ctx.createGain();
    emp.type = "sawtooth";
    emp.frequency.setValueAtTime(1150 * pitch, t0);
    emp.frequency.exponentialRampToValueAtTime(36, t0 + dur * 0.85);
    empG.gain.setValueAtTime(0.6, t0);
    empG.gain.exponentialRampToValueAtTime(0.001, t0 + dur * 0.9);
    emp.connect(empG);
    empG.connect(bus);
    emp.start(t0);
    emp.stop(t0 + dur);

    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(155 * pitch, t0);
    sub.frequency.exponentialRampToValueAtTime(28, t0 + dur);
    subG.gain.setValueAtTime(0.95, t0);
    subG.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    sub.connect(subG);
    subG.connect(bus);
    sub.start(t0);
    sub.stop(t0 + dur);

    if (this.whiteNoiseBuf) {
      const ns = ctx.createBufferSource();
      ns.buffer = this.whiteNoiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "lowpass";
      bp.frequency.setValueAtTime(3200, t0);
      bp.frequency.exponentialRampToValueAtTime(110, t0 + dur);
      bp.Q.value = 2.4;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.75, t0);
      ng.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      ns.connect(bp);
      bp.connect(ng);
      ng.connect(bus);
      ns.start(t0, 0, dur);
    }
  }

  stageClear() {
    if (this._tryPlaySample("stage_clear", 0.02, 0.85)) return;
    if (!this._ready()) return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const bus = ctx.createGain();
    bus.gain.value = 0.55;
    bus.connect(this.busIn);
    if (this.delaySend) bus.connect(this.delaySend);

    notes.forEach((n, i) => {
      const st = t0 + i * 0.09;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(n, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.65, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
      osc.connect(g);
      g.connect(bus);
      osc.start(st);
      osc.stop(st + 0.3);
    });
  }

  victory() {
    if (this._tryPlaySample("victory", 0.02, 0.9)) return;
    if (!this._ready()) return;

    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.value = 0.58;
    bus.connect(this.busIn);
    if (this.delaySend) bus.connect(this.delaySend);
    if (this.reverbSend) bus.connect(this.reverbSend);

    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => {
      const st = t0 + i * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(n, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.65, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.36);
      osc.connect(g);
      g.connect(bus);
      osc.start(st);
      osc.stop(st + 0.38);
    });

    // Acorde final sustentado
    [523.25, 783.99, 1046.5].forEach((n) => {
      const st = t0 + 0.55;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.32, st + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, st + 1.1);
      osc.connect(g);
      g.connect(bus);
      osc.start(st);
      osc.stop(st + 1.15);
    });
  }

  warp() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const dur = 0.95;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.001, t0);
    bus.gain.linearRampToValueAtTime(0.45, t0 + 0.14);
    bus.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    bus.connect(this.busIn);
    if (this.reverbSend) bus.connect(this.reverbSend);

    // Turbina / propulsor em aceleração
    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, t0);
    osc.frequency.exponentialRampToValueAtTime(860, t0 + dur * 0.85);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(320, t0);
    filter.frequency.exponentialRampToValueAtTime(2400, t0 + dur * 0.85);
    filter.Q.value = 2.2;

    osc.connect(filter);
    filter.connect(bus);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);

    // Sub-harmônico suave de salto espacial
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(90, t0);
    sub.frequency.exponentialRampToValueAtTime(320, t0 + dur * 0.8);
    const subG = ctx.createGain();
    subG.gain.value = 0.45;
    sub.connect(subG);
    subG.connect(bus);
    sub.start(t0);
    sub.stop(t0 + dur + 0.02);
  }

  chronoEmp() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.55, t0);
    bus.gain.exponentialRampToValueAtTime(0.001, t0 + 0.95);
    bus.connect(this.busIn);
    if (this.reverbSend) bus.connect(this.reverbSend);
    if (this.delaySend) bus.connect(this.delaySend);

    // Queda temporal (time dilation sweep)
    const sweep = ctx.createOscillator();
    sweep.type = "sine";
    sweep.frequency.setValueAtTime(920, t0);
    sweep.frequency.exponentialRampToValueAtTime(78, t0 + 0.75);
    sweep.connect(bus);
    sweep.start(t0);
    sweep.stop(t0 + 0.78);

    // Cristal harmônico ciano
    [1174.66, 880, 587.33].forEach((freq, idx) => {
      const st = t0 + idx * 0.06;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.28, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.42);
      o.connect(g);
      g.connect(bus);
      o.start(st);
      o.stop(st + 0.45);
    });
  }

  megaBeam() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const dur = 1.45;
    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.001, t0);
    bus.gain.linearRampToValueAtTime(0.56, t0 + 0.12);
    bus.gain.setValueAtTime(0.48, t0 + 0.95);
    bus.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    bus.connect(this.busIn);
    if (this.reverbSend) bus.connect(this.reverbSend);

    const saw = ctx.createOscillator();
    saw.type = "sawtooth";
    saw.frequency.setValueAtTime(95, t0);
    saw.frequency.linearRampToValueAtTime(142, t0 + 0.18);
    saw.frequency.linearRampToValueAtTime(112, t0 + dur);

    const filt = ctx.createBiquadFilter();
    filt.type = "lowpass";
    filt.frequency.setValueAtTime(650, t0);
    filt.frequency.exponentialRampToValueAtTime(2200, t0 + 0.18);
    filt.frequency.exponentialRampToValueAtTime(820, t0 + dur);

    saw.connect(filt);
    filt.connect(bus);
    saw.start(t0);
    saw.stop(t0 + dur + 0.02);

    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.setValueAtTime(58, t0);
    sub.connect(bus);
    sub.start(t0);
    sub.stop(t0 + dur + 0.02);
  }

  valkyrieSwarm() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const bus = ctx.createGain();
    bus.gain.value = 0.45;
    bus.connect(this.busIn);
    if (this.delaySend) bus.connect(this.delaySend);

    const notes = [587.33, 739.99, 880, 1174.66, 1479.98, 1760];
    notes.forEach((freq, i) => {
      const st = t0 + i * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, st);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, st + 0.16);
      g.gain.setValueAtTime(0.32, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
      osc.connect(g);
      g.connect(bus);
      osc.start(st);
      osc.stop(st + 0.24);
    });
  }

  shieldDeflect() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(1450, t0);
    osc.frequency.exponentialRampToValueAtTime(620, t0 + 0.07);
    g.gain.setValueAtTime(0.22, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.075);
    osc.connect(g);
    g.connect(this.busIn);
    osc.start(t0);
    osc.stop(t0 + 0.08);
  }

  vortexHum() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const dur = 1.1;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(125, t0);
    osc.frequency.exponentialRampToValueAtTime(52, t0 + dur);
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(0.46, t0 + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.busIn);
    if (this.reverbSend) g.connect(this.reverbSend);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  bubblePop() {
    if (!this._ready()) return;
    try {
      const ctx = this.ctx;
      const t0 = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(340, t0);
      osc.frequency.exponentialRampToValueAtTime(980, t0 + 0.065);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.32, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
      osc.connect(g);
      g.connect(this.busIn);
      osc.start(t0);
      osc.stop(t0 + 0.1);
    } catch (_) {}
  }

  _preloadStartVoice(url = "assets/sfx/bebe-bryan.ogg") {
    if (this._startVoiceBuf || this._startVoiceLoading || !this.ctx) return;
    this._startVoiceLoading = true;
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((buf) => this.ctx.decodeAudioData(buf))
      .then((decoded) => {
        this._startVoiceBuf = decoded;
        this._startVoiceLoading = false;
      })
      .catch(() => {
        this._startVoiceLoading = false;
      });
  }

  playStartVoice(url = "assets/sfx/bebe-bryan.ogg", onDone) {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      if (typeof onDone === "function") onDone();
    };

    if (this.muted || !this._ready()) {
      setTimeout(finish, 600);
      return;
    }

    const playDecoded = (audioBuf) => {
      try {
        const ctx = this.ctx;
        const ch = audioBuf.getChannelData(0);
        const sr = audioBuf.sampleRate;
        const threshold = 0.015;

        // Corta silêncio inicial e final automaticamente
        let startIdx = 0;
        for (let i = 0; i < ch.length; i++) {
          if (Math.abs(ch[i]) > threshold) {
            startIdx = Math.max(0, i - Math.floor(sr * 0.008));
            break;
          }
        }
        let endIdx = ch.length - 1;
        for (let i = ch.length - 1; i > startIdx; i--) {
          if (Math.abs(ch[i]) > threshold * 0.8) {
            endIdx = Math.min(ch.length - 1, i + Math.floor(sr * 0.04));
            break;
          }
        }

        // Normaliza o pico da voz no trecho útil
        let peak = 0.01;
        for (let i = startIdx; i <= endIdx; i++) {
          const a = Math.abs(ch[i]);
          if (a > peak) peak = a;
        }
        const normGain = Math.min(3.5, 1.55 / peak);

        const src = ctx.createBufferSource();
        src.buffer = audioBuf;

        // Cadeia de aprimoramento de qualidade vocal (limpeza de graves + presença)
        const hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 95;

        const eq = ctx.createBiquadFilter();
        eq.type = "peaking";
        eq.frequency.value = 2600;
        eq.Q.value = 1.1;
        eq.gain.value = 4.0;

        const gain = ctx.createGain();
        gain.gain.value = normGain;

        // Compressor dedicado direto na saída (não reduzido pelo sfxMasterVol 0.52)
        const voiceComp = ctx.createDynamicsCompressor();
        voiceComp.threshold.value = -10;
        voiceComp.knee.value = 6;
        voiceComp.ratio.value = 4;
        voiceComp.attack.value = 0.002;
        voiceComp.release.value = 0.1;

        src.connect(hp);
        hp.connect(eq);
        eq.connect(gain);
        gain.connect(voiceComp);
        voiceComp.connect(ctx.destination);
        if (this.reverbSend) {
          const rv = ctx.createGain();
          rv.gain.value = 0.16;
          gain.connect(rv);
          rv.connect(this.reverbSend);
        }

        const offset = startIdx / sr;
        const duration = Math.max(0.15, (endIdx - startIdx) / sr);
        src.onended = finish;
        src.start(ctx.currentTime, offset, duration);
        setTimeout(finish, Math.ceil((duration + 0.18) * 1000));
      } catch (_) {
        setTimeout(finish, 500);
      }
    };

    if (this._startVoiceBuf) {
      playDecoded(this._startVoiceBuf);
      return;
    }

    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then((buf) => this.ctx.decodeAudioData(buf))
      .then((decoded) => {
        this._startVoiceBuf = decoded;
        playDecoded(decoded);
      })
      .catch(() => {
        // Fallback em HTMLAudioElement se fetch/decode falhar
        try {
          const el = new Audio(url);
          el.onended = finish;
          el.onerror = finish;
          el.play().catch(finish);
          setTimeout(finish, 3000);
        } catch (_) {
          finish();
        }
      });
  }
}

window.sfx = new AudioManager();
