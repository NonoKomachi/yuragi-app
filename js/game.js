const GENKI_CFG = {
  periodStart: 1100,
  periodMin: 550,
  periodMax: 1100,
  periodStep: -45,
  goalHits: 8,
  hitWindow: [0.38, 0.62],
  instruction: "光が広がった瞬間にタップ!",
  colorStart: [255, 183, 94],
  colorEnd: [255, 107, 129]
};

const CHINSEI_CFG = {
  periodStart: 3200,
  periodMin: 3200,
  periodMax: 6000,
  periodStep: 280,
  goalHits: 6,
  hitWindow: [0.38, 0.62],
  instruction: "いちばん大きくなったところでタップ",
  colorStart: [99, 139, 255],
  colorEnd: [52, 31, 151]
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function lerpColor(c1, c2, t) {
  return c1.map((v, i) => Math.round(lerp(v, c2[i], t)));
}

export class PulseGame {
  constructor({ mode, circleEl, feedbackEl, instructionEl, dotsEl, tapTarget, onComplete }) {
    this.mode = mode;
    this.circleEl = circleEl;
    this.feedbackEl = feedbackEl;
    this.instructionEl = instructionEl;
    this.dotsEl = dotsEl;
    this.tapTarget = tapTarget;
    this.onComplete = onComplete;
    this.cfg = mode === "genki" ? GENKI_CFG : CHINSEI_CFG;
    this._boundTap = this._handleTap.bind(this);
    this._raf = null;
  }

  start() {
    this.hits = 0;
    this.period = this.cfg.periodStart;
    this.cycleStart = performance.now();
    this.hitRegisteredThisCycle = false;
    this.running = true;
    this.instructionEl.textContent = this.cfg.instruction;
    this.feedbackEl.textContent = " ";
    this._renderDots();
    this.tapTarget.addEventListener("pointerdown", this._boundTap);
    this._loop();
  }

  stop() {
    this.running = false;
    if (this._raf) cancelAnimationFrame(this._raf);
    this.tapTarget.removeEventListener("pointerdown", this._boundTap);
  }

  _renderDots() {
    this.dotsEl.innerHTML = "";
    for (let i = 0; i < this.cfg.goalHits; i++) {
      const dot = document.createElement("span");
      dot.className = "score-dot";
      this.dotsEl.appendChild(dot);
    }
  }

  _updateDots() {
    const dots = this.dotsEl.children;
    for (let i = 0; i < dots.length; i++) {
      dots[i].classList.toggle("score-dot--filled", i < this.hits);
    }
  }

  _currentPhase(now) {
    const t = now - this.cycleStart;
    return Math.min(t / this.period, 1);
  }

  _loop() {
    if (!this.running) return;
    const now = performance.now();
    let phase = this._currentPhase(now);

    if (phase >= 1) {
      this.cycleStart = now;
      this.hitRegisteredThisCycle = false;
      phase = 0;
    }

    const scale = 0.35 + 0.65 * Math.sin(phase * Math.PI);
    const progress = this.hits / this.cfg.goalHits;
    const color = lerpColor(this.cfg.colorStart, this.cfg.colorEnd, progress);

    this.circleEl.style.transform = `scale(${scale.toFixed(3)})`;
    this.circleEl.style.background = `radial-gradient(circle at 35% 30%, rgba(255,255,255,0.35), rgba(${color[0]},${color[1]},${color[2]},0.95))`;
    this.circleEl.style.boxShadow = `0 0 ${Math.round(40 + scale * 60)}px rgba(${color[0]},${color[1]},${color[2]},0.65)`;

    this._raf = requestAnimationFrame(() => this._loop());
  }

  _handleTap() {
    if (!this.running) return;
    const now = performance.now();
    const phase = this._currentPhase(now);
    const [lo, hi] = this.cfg.hitWindow;

    if (phase >= lo && phase <= hi && !this.hitRegisteredThisCycle) {
      this.hitRegisteredThisCycle = true;
      this.hits++;
      this._updateDots();
      this._flash(true);

      this.period = Math.min(
        this.cfg.periodMax,
        Math.max(this.cfg.periodMin, this.period + this.cfg.periodStep)
      );
      this.cycleStart = now;

      if (this.hits >= this.cfg.goalHits) {
        this.stop();
        setTimeout(() => this.onComplete(), 450);
      }
    } else {
      this._flash(false);
    }
  }

  _flash(success) {
    this.feedbackEl.textContent = success ? "いいね!" : "もう少し…";
    this.feedbackEl.classList.remove("game-feedback--pop");
    void this.feedbackEl.offsetWidth;
    this.feedbackEl.classList.add("game-feedback--pop");
  }
}
