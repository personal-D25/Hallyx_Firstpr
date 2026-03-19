import React, { useEffect, useRef } from 'react';

const PARTICLE_COUNT = 1200;
const MAX_LINES_PER_PARTICLE = 3;
const CONNECTION_DISTANCE = 80;
const REPEL_DISTANCE = 120;

function createParticle(width, height) {
  return {
    x:   Math.random() * width,
    y:   Math.random() * height,
    vx:  (Math.random() - 0.5) * 0.4,
    vy:  (Math.random() - 0.5) * 0.4,
    r:   Math.random() * 1.2 + 0.6,
    opacity: Math.random() * 0.5 + 0.3,
  };
}

function lerpColor(a, b, t) {
  const ah = parseInt(a.slice(1), 16);
  const bh = parseInt(b.slice(1), 16);
  const ar = (ah >> 16) & 0xff, ag = (ah >> 8) & 0xff, ab = ah & 0xff;
  const br = (bh >> 16) & 0xff, bg = (bh >> 8) & 0xff, bb = bh & 0xff;
  const rr = Math.round(ar + (br - ar) * t);
  const rg = Math.round(ag + (bg - ag) * t);
  const rb = Math.round(ab + (bb - ab) * t);
  return `rgb(${rr},${rg},${rb})`;
}

function getScrollColor() {
  const scrollY  = window.scrollY;
  const maxScroll = document.body.scrollHeight - window.innerHeight || 1;
  const t = Math.min(scrollY / maxScroll, 1);

  if (t < 0.5) return lerpColor('#7C3AED', '#06B6D4', t * 2);
  return lerpColor('#06B6D4', '#10B981', (t - 0.5) * 2);
}

const ParticleCanvas = () => {
  const canvasRef = useRef(null);
  const mouseRef  = useRef({ x: -999, y: -999 });
  const rafRef    = useRef(null);
  const particles = useRef([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
      particles.current = Array.from({ length: PARTICLE_COUNT }, () =>
        createParticle(canvas.width, canvas.height)
      );
    };

    const onMouseMove = (e) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove);

    const draw = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const baseColor = getScrollColor();
      const mx        = mouseRef.current.x;
      const my        = mouseRef.current.y;

      particles.current.forEach((p) => {
        // Repel from mouse
        const dx   = p.x - mx;
        const dy   = p.y - my;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < REPEL_DISTANCE && dist > 0) {
          const force = (REPEL_DISTANCE - dist) / REPEL_DISTANCE;
          p.vx += (dx / dist) * force * 0.8;
          p.vy += (dy / dist) * force * 0.8;
        }

        // Clamp velocity
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (speed > 2) {
          p.vx = (p.vx / speed) * 2;
          p.vy = (p.vy / speed) * 2;
        }

        // Apply slight drag
        p.vx *= 0.99;
        p.vy *= 0.99;

        // Move
        p.x += p.vx;
        p.y += p.vy;

        // Wrap edges
        if (p.x < 0) p.x = width;
        if (p.x > width) p.x = 0;
        if (p.y < 0) p.y = height;
        if (p.y > height) p.y = 0;

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = baseColor;
        ctx.globalAlpha = p.opacity;
        ctx.fill();
      });

      // Connection lines — max 3 per particle
      ctx.globalAlpha = 1;
      for (let i = 0; i < particles.current.length; i++) {
        const p   = particles.current[i];
        let lines = 0;
        for (let j = i + 1; j < particles.current.length && lines < MAX_LINES_PER_PARTICLE; j++) {
          const q  = particles.current[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d  = Math.sqrt(dx * dx + dy * dy);
          if (d < CONNECTION_DISTANCE) {
            const op = (1 - d / CONNECTION_DISTANCE) * 0.25;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = baseColor;
            ctx.globalAlpha = op;
            ctx.lineWidth   = 0.7;
            ctx.stroke();
            lines++;
          }
        }
      }
      ctx.globalAlpha = 1;

      rafRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position:   'fixed',
        top:        0,
        left:       0,
        width:      '100vw',
        height:     '100vh',
        zIndex:     0,
        pointerEvents: 'none',
        opacity:    0.7,
      }}
    />
  );
};

export default ParticleCanvas;
