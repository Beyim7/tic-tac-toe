import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Lightweight canvas confetti burst. Renders only while active, caps DPR
 * and particle count, and tears itself down after the animation.
 */
export default function Confetti({ fire, colors }) {
  const ref = useRef(null);
  const colorsRef = useRef(colors);
  colorsRef.current = colors;

  useEffect(() => {
    if (!fire) return undefined;
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = Math.round(Math.min(160, Math.max(70, w / 8)));
    const particles = Array.from({ length: count }, (_, i) => {
      const fromLeft = i % 2 === 0;
      const angle = (fromLeft ? -60 : -120) + (Math.random() - 0.5) * 50;
      const speed = 9 + Math.random() * 9;
      return {
        x: fromLeft ? -10 : w + 10,
        y: h * (0.55 + Math.random() * 0.25),
        vx: Math.cos((angle * Math.PI) / 180) * speed * (w < 600 ? 0.75 : 1),
        vy: Math.sin((angle * Math.PI) / 180) * speed,
        size: 5 + Math.random() * 6,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: colorsRef.current[i % colorsRef.current.length],
        shape: i % 3, // 0 rect, 1 circle, 2 ribbon
        tilt: Math.random() * Math.PI,
      };
    });

    let raf;
    const start = performance.now();
    const DURATION = 3200;
    const frame = (now) => {
      const t = now - start;
      ctx.clearRect(0, 0, w, h);
      const fade = t > DURATION - 700 ? Math.max(0, (DURATION - t) / 700) : 1;
      for (const p of particles) {
        p.vy += 0.28;
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        p.tilt += 0.12;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 1) {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2.4, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const sy = p.shape === 2 ? Math.abs(Math.cos(p.tilt)) : 1;
          ctx.fillRect(-p.size / 2, (-p.size / 4) * sy, p.size, (p.size / 2) * sy);
        }
        ctx.restore();
      }
      if (t < DURATION) raf = requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      ctx.clearRect(0, 0, w, h);
    };
  }, [fire]);

  // Portalled to <body> so it always renders above dialogs.
  return createPortal(<canvas ref={ref} className="confetti" aria-hidden="true" />, document.body);
}
