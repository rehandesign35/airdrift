// Contour field for the setup window. Each step shifts the crest.
class Sky {
  constructor(canvas) {
    this.canvas = canvas;
  }

  climb(progress) {
    const canvas = this.canvas;
    const scale = window.devicePixelRatio;
    canvas.width = 720 * scale;
    canvas.height = 596 * scale;
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    const light = progress === 1;
    ctx.fillStyle = light ? "#fff0dc" : "#1c1b1b";
    ctx.fillRect(0, 0, 720, 596);
    const glow = ctx.createRadialGradient(520, 165, 0, 520, 165, 380);
    glow.addColorStop(0, "#f07e422e");
    glow.addColorStop(1, "#f07e4200");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 720, 596);
    ctx.strokeStyle = light ? "#ac4628" : "#ff9c62";
    ctx.globalAlpha = progress === 0 ? 0.54 : 0.13;
    for (let i = 0; i < 44; i++) {
      const crest = 38 + progress * 245;
      ctx.beginPath();
      ctx.moveTo(-10, 115 + i * 6);
      ctx.bezierCurveTo(265, 70 + i * 15, 354, crest + 400 - i * 10, 484, crest + i * 4);
      ctx.bezierCurveTo(570, crest - 180 + i * 8, 640, 236 + i * 3, 730, 95 + i * 5);
      ctx.stroke();
    }
  }
}
