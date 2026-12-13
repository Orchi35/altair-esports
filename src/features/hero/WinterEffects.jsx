import { useEffect, useRef } from "react";

const tau = Math.PI * 2;
const ice = "#d8f3ff";
const gold = "#ffda91";

function fireworks(ctx, time, w, h, compact) {
  const burst = Math.floor(time / 3.6);
  const age = time % 3.6;
  if (age > 2.2) return;
  const x = w * ((compact ? .16 : .55) + .045 * Math.sin(burst * 4));
  const y = h * (.21 + .05 * Math.cos(burst * 2));
  const size = Math.min(h * .2, w * .13);
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = burst % 2 ? ice : gold;
  ctx.lineWidth = compact ? 1 : 1.45;
  ctx.lineCap = "round";
  for (let i = 0; i < 54; i++) {
    const a = i * 2.4 + burst;
    const speed = size * (.78 + .24 * Math.cos(i * 32));
    const point = (t) => {
      const r = speed * (1 - Math.exp(-2.8 * t));
      return [r * Math.cos(a), r * Math.sin(a) + size * .14 * t * t];
    };
    ctx.globalAlpha = Math.max(0, 1 - age / (1.85 + .35 * Math.sin(i))) * .9;
    ctx.beginPath();
    ctx.moveTo(...point(Math.max(0, age - .12)));
    ctx.lineTo(...point(age));
    ctx.stroke();
  }
  ctx.restore();
}

export default function WinterEffects({ compact = false }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const flakes = Array.from({ length: compact ? 48 : 160 }, () => ({
      x: Math.random(), y: Math.random(), depth: Math.random() ** 2,
      phase: Math.random() * tau,
    }));
    let frame, previous, visible = false, time = .5;
    let w, h;
    const resize = new ResizeObserver(() => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const scale = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
    });
    function draw(now) {
      frame = requestAnimationFrame(draw);
      if (!w || !h || now - previous < 32) return;
      time += Math.min((now - previous) / 1000, .1);
      previous = now;
      ctx.clearRect(0, 0, w, h);
      fireworks(ctx, time, w, h, compact);
      ctx.fillStyle = ice;
      for (const { x, y, depth, phase } of flakes) {
        const px = (x * w + time * (9 + depth * 14) + 24 * Math.sin(time + phase) + 28) % (w + 8) - 4;
        const py = (y * h + time * (18 + depth * 48)) % (h + 8) - 4;
        ctx.globalAlpha = .34 + depth * .37 + .17 * Math.cos(phase + time * 2);
        ctx.beginPath();
        ctx.arc(px, py, .7 + depth * (compact ? 1.3 : 2), 0, tau);
        ctx.fill();
      }
      // Stagger four-point glints along the edge of the flag.
      for (let i = 0; i < 12; i++) {
        const pulse = Math.max(0, Math.cos(time * 2 + i * 2.4)) ** 10;
        if (pulse < .02) continue;
        ctx.save();
        ctx.translate(w * (.69 + .3 * Math.sin(i * 7) ** 2), h * (.06 + .77 * ((i * .618) % 1)));
        ctx.globalAlpha = pulse;
        ctx.fillStyle = i % 2 ? ice : gold;
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 8;
        const radius = (compact ? 7 : 12) * pulse;
        ctx.beginPath();
        for (let j = 0; j < 4; j++) {
          ctx.lineTo(0, -radius);
          ctx.quadraticCurveTo(0, 0, radius, 0);
          ctx.rotate(Math.PI / 2);
        }
        ctx.fill();
        ctx.restore();
      }
    }
    function sync() {
      cancelAnimationFrame(frame);
      if (motion.matches) ctx.clearRect(0, 0, w, h);
      if (motion.matches || document.hidden || !visible) return;
      previous = performance.now();
      frame = requestAnimationFrame(draw);
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    resize.observe(canvas);
    observer.observe(canvas);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [compact]);
  return <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}/>;
}
