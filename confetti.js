// confetti.js - 외부 라이브러리 없는 경량 Confetti 효과
class ConfettiEffect {
  constructor() {
    this.canvas = null;
    this.ctx = null;
    this.particles = [];
    this.animationId = null;
    this.isActive = false;
    this.colors = ['#f43f5e', '#ec4899', '#d946ef', '#a855f7', '#6366f1', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#fbbf24'];
  }

  init() {
    if (this.canvas) return;
    this.canvas = document.createElement('canvas');
    this.canvas.id = 'confetti-canvas';
    this.canvas.style.position = 'fixed';
    this.canvas.style.top = '0';
    this.canvas.style.left = '0';
    this.canvas.style.width = '100vw';
    this.canvas.style.height = '100vh';
    this.canvas.style.pointerEvents = 'none';
    this.canvas.style.zIndex = '9999';
    document.body.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d');

    window.addEventListener('resize', () => {
      if (this.canvas) {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
      }
    });
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  }

  start(duration = 3500) {
    if (!this.canvas) this.init();
    if (this.isActive) return;
    this.isActive = true;
    this.particles = [];

    // 파티클 120개 생성
    const particleCount = Math.min(window.innerWidth / 8, 140);
    for (let i = 0; i < particleCount; i++) {
      this.particles.push({
        x: window.innerWidth * Math.random(),
        y: -20 - Math.random() * 50,
        size: Math.random() * 8 + 6,
        color: this.colors[Math.floor(Math.random() * this.colors.length)],
        tilt: Math.random() * 10 - 10,
        tiltAngleIncremental: (Math.random() * 0.07) + 0.05,
        tiltAngle: 0,
        speedX: (Math.random() * 4) - 2,
        speedY: (Math.random() * 3) + 3,
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() * 6) - 3,
        opacity: 1
      });
    }

    const startTime = performance.now();

    const loop = (currentTime) => {
      const elapsed = currentTime - startTime;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.tiltAngle += p.tiltAngleIncremental;
        p.y += p.speedY;
        p.x += p.speedX;
        p.tilt = Math.sin(p.tiltAngle) * 12;
        p.rotation += p.rotationSpeed;

        if (elapsed > duration - 1000) {
          p.opacity = Math.max(0, (duration - elapsed) / 1000);
        }

        this.ctx.save();
        this.ctx.globalAlpha = p.opacity;
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate((p.rotation * Math.PI) / 180);
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2 + p.tilt);
        this.ctx.restore();

        // 바닥을 지나면 재활용 (지정 시간 전까지만)
        if (p.y > this.canvas.height && elapsed < duration - 1000) {
          p.x = Math.random() * this.canvas.width;
          p.y = -10;
        }
      }

      if (elapsed < duration) {
        this.animationId = requestAnimationFrame(loop);
      } else {
        this.stop();
      }
    };

    this.animationId = requestAnimationFrame(loop);
  }

  stop() {
    this.isActive = false;
    if (this.animationId) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }
}

window.confetti = new ConfettiEffect();
