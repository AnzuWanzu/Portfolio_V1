import { useEffect, useRef } from "react";
import type { Theme } from "../useTheme";

const RAMP = " .·:-=+*#%@";
const FONT_SIZE = 13;
const LINE_HEIGHT = 15;
const FPS = 30;

type Fish = { x: number; y: number; angle: number; speed: number; size: number; trail: { x: number; y: number }[] };
type Ripple = { x: number; y: number; born: number; strength: number };

/**
 * A pure-ASCII koi pond. Fish are density blobs that swim, flee the pointer,
 * and leave wakes; clicks drop ripples. Everything renders as monospace text.
 */
export default function AsciiPond({ theme }: { theme: Theme }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (import.meta.env.MODE === "test") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#0a0a0a";
    const pointer = { x: -9999, y: -9999, active: false, lastRipple: 0 };
    const ripples: Ripple[] = [];
    let fish: Fish[] = [];
    let width = 0, height = 0, cols = 0, rows = 0, charW = 8;
    let raf = 0, last = 0, visible = true;
    let zones: { l: number; t: number; r: number; b: number }[] = [];

    // Fish steer around any text in the hero marked with data-pond-avoid.
    const measureZones = () => {
      const base = canvas.getBoundingClientRect();
      const pad = 28;
      zones = Array.from(canvas.parentElement?.querySelectorAll<HTMLElement>("[data-pond-avoid]") ?? []).map((el) => {
        const b = el.getBoundingClientRect();
        return { l: b.left - base.left - pad, t: b.top - base.top - pad, r: b.right - base.left + pad, b: b.bottom - base.top + pad };
      });
    };
    const start = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${FONT_SIZE}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.textBaseline = "top";
      charW = ctx.measureText("M").width || 8;
      cols = Math.ceil(width / charW);
      rows = Math.ceil(height / LINE_HEIGHT);
      measureZones();
      if (fish.length === 0) {
        const count = width < 700 ? 3 : 5;
        fish = Array.from({ length: count }, (_, i) => ({
          x: width * (0.6 + 0.35 * Math.random()),
          y: height * (0.15 + 0.7 * Math.random()),
          angle: Math.random() * Math.PI * 2,
          speed: 38 + i * 7,
          size: (width < 700 ? 15 : 22) + (i % 2) * 5,
          trail: [],
        }));
      }
    };

    const step = (dt: number, t: number) => {
      for (const f of fish) {
        // gentle wander
        f.angle += Math.sin(t * 0.0006 + f.speed) * 0.012;
        // flee the pointer
        const dx = f.x - pointer.x, dy = f.y - pointer.y;
        const d = Math.hypot(dx, dy);
        let speed = f.speed;
        if (pointer.active && d < 170) {
          const away = Math.atan2(dy, dx);
          f.angle += Math.sin(away - f.angle) * 0.12;
          speed *= 1 + (1 - d / 170) * 2.2;
        }
        // stay inside the pond
        const margin = 60;
        const toCentre = Math.atan2(height / 2 - f.y, width * 0.6 - f.x);
        if (f.x < margin || f.x > width - margin || f.y < margin || f.y > height - margin) {
          f.angle += Math.sin(toCentre - f.angle) * 0.06;
        }
        for (const z of zones) {
          const nx = Math.max(z.l, Math.min(f.x, z.r));
          const ny = Math.max(z.t, Math.min(f.y, z.b));
          const inside = f.x > z.l && f.x < z.r && f.y > z.t && f.y < z.b;
          const zd = inside ? 0 : Math.hypot(f.x - nx, f.y - ny);
          if (zd < 90) {
            const away = inside ? Math.atan2(f.y - (z.t + z.b) / 2, f.x - (z.l + z.r) / 2) : Math.atan2(f.y - ny, f.x - nx);
            f.angle += Math.sin(away - f.angle) * (inside ? 0.25 : (1 - zd / 90) * 0.12);
          }
        }
        f.x += Math.cos(f.angle) * speed * dt;
        f.y += Math.sin(f.angle) * speed * dt;
        f.trail.unshift({ x: f.x, y: f.y });
        if (f.trail.length > 60) f.trail.pop();
      }
      for (let i = ripples.length - 1; i >= 0; i--) if (t - ripples[i].born > 2600) ripples.splice(i, 1);
    };

    const field = new Float32Array(1);
    let buffer = field;

    const draw = (t: number) => {
      const n = cols * rows;
      if (buffer.length !== n) buffer = new Float32Array(n);
      const s = (t - start) / 1000;

      // water: slow interference of waves
      for (let r = 0; r < rows; r++) {
        const y = r * LINE_HEIGHT;
        for (let c = 0; c < cols; c++) {
          const x = c * charW;
          const w =
            Math.sin(x * 0.012 + s * 0.7 + Math.sin(y * 0.02 + s * 0.4) * 1.6) *
            Math.cos(y * 0.018 - s * 0.5);
          buffer[r * cols + c] = Math.max(0, w) * 0.22;
        }
      }

      // stamp a blob into the field
      const stamp = (px: number, py: number, radius: number, amount: number) => {
        const c0 = Math.max(0, Math.floor((px - radius) / charW));
        const c1 = Math.min(cols - 1, Math.ceil((px + radius) / charW));
        const r0 = Math.max(0, Math.floor((py - radius) / LINE_HEIGHT));
        const r1 = Math.min(rows - 1, Math.ceil((py + radius) / LINE_HEIGHT));
        const inv = 1 / (radius * radius);
        for (let r = r0; r <= r1; r++) {
          const dy = r * LINE_HEIGHT + LINE_HEIGHT / 2 - py;
          for (let c = c0; c <= c1; c++) {
            const dx = c * charW + charW / 2 - px;
            const k = 1 - (dx * dx + dy * dy) * inv;
            if (k > 0) buffer[r * cols + c] += amount * k * k;
          }
        }
      };

      // koi: head, body tapering along the trail, flicking tail fins
      for (const f of fish) {
        const len = f.trail.length;
        for (let i = 0; i < len; i += 3) {
          const p = f.trail[i];
          const u = i / 60;
          const radius = f.size * (1 - u * 0.85) * (i === 0 ? 0.9 : 1);
          stamp(p.x, p.y, Math.max(4, radius), 1.15 - u * 0.4);
        }
        if (len > 45) {
          const tail = f.trail[45];
          const prev = f.trail[40];
          const a = Math.atan2(tail.y - prev.y, tail.x - prev.x);
          const flick = Math.sin(s * 9 + f.speed) * 0.5;
          for (const side of [-1, 1]) {
            const fa = a + side * 0.55 + flick;
            stamp(tail.x + Math.cos(fa) * f.size * 0.9, tail.y + Math.sin(fa) * f.size * 0.9, f.size * 0.45, 0.9);
          }
        }
      }

      // ripples: expanding rings
      for (const rp of ripples) {
        const age = (t - rp.born) / 1000;
        const R = age * 190;
        const amp = rp.strength * Math.max(0, 1 - age / 2.6);
        const r0 = Math.max(0, Math.floor((rp.y - R - 20) / LINE_HEIGHT));
        const r1 = Math.min(rows - 1, Math.ceil((rp.y + R + 20) / LINE_HEIGHT));
        for (let r = r0; r <= r1; r++) {
          const dy = r * LINE_HEIGHT - rp.y;
          for (let c = 0; c < cols; c++) {
            const dx = c * charW - rp.x;
            const ring = Math.sqrt(dx * dx + dy * dy) - R;
            if (ring > -24 && ring < 24) buffer[r * cols + c] += amp * Math.cos((ring / 24) * Math.PI * 0.5) ** 2;
          }
        }
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = ink;
      const top = RAMP.length - 1;
      for (let r = 0; r < rows; r++) {
        let line = "";
        for (let c = 0; c < cols; c++) {
          const v = buffer[r * cols + c];
          line += RAMP[Math.min(top, Math.floor(v * top))];
        }
        ctx.fillText(line, 0, r * LINE_HEIGHT);
      }
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || t - last < 1000 / FPS) return;
      const dt = Math.min((t - (last || t)) / 1000, 0.1);
      last = t;
      step(dt, t);
      draw(t);
    };

    const toLocal = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onMove = (e: PointerEvent) => {
      const p = toLocal(e);
      if (p.y < 0 || p.y > height) { pointer.active = false; return; }
      pointer.x = p.x; pointer.y = p.y; pointer.active = true;
      const now = performance.now();
      if (now - pointer.lastRipple > 450) {
        ripples.push({ x: p.x, y: p.y, born: now, strength: 0.35 });
        pointer.lastRipple = now;
      }
    };
    const onLeave = () => { pointer.active = false; };
    const onDown = (e: PointerEvent) => {
      const p = toLocal(e);
      if (p.y >= 0 && p.y <= height) ripples.push({ x: p.x, y: p.y, born: performance.now(), strength: 1 });
    };

    resize();
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(canvas);
    window.addEventListener("resize", resize);

    if (reduced) {
      for (let i = 0; i < 60; i++) step(1 / 30, start + i * 33);
      draw(start);
    } else {
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerdown", onDown);
      document.addEventListener("pointerleave", onLeave);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [theme]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Animated ASCII koi pond. Move the pointer to scare the fish and click to make ripples."
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full select-none opacity-35 [mask-image:linear-gradient(to_right,rgb(0_0_0/0.35),black_70%)] md:opacity-60 md:[mask-image:linear-gradient(to_right,transparent_5%,rgb(0_0_0/0.4)_40%,black_75%)] dark:md:opacity-55"
    />
  );
}
