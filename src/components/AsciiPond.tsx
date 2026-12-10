import { useEffect, useRef } from "react";
import type { Theme } from "../useTheme";

const FONT_SIZE = 10;
const LINE_HEIGHT = 11;
// No "=", "-" or "~": the font joins runs of those into ligature bars.
const FISH_RAMP = " .:;ox*%#@";
const WATER_RAMP = " .·:;+*";
const DAMPING = 0.986;

type Fish = {
  x: number;
  y: number;
  heading: number;
  targetHeading: number;
  speed: number;
  cruise: number;
  length: number;
  width: number;
  phase: number;
  seed: number;
  nextTurn: number;
};

type Zone = { l: number; t: number; r: number; b: number };

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const angleDiff = (a: number, b: number) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

/** Half-width of a koi body at position t (0 = nose, 1 = tail tip), as a fraction of max width. */
function bodyProfile(t: number) {
  if (t < 0.12) return Math.sqrt(t / 0.12) * 0.92; // rounded head
  if (t < 0.4) return 0.92 + ((t - 0.12) / 0.28) * 0.08; // shoulders, widest point
  if (t < 0.78) {
    const k = (t - 0.4) / 0.38;
    return 1 - k * k * 0.82; // taper to the tail stalk
  }
  return 0;
}

/**
 * An ASCII koi pond. Water is a damped 2D wave simulation rendered by slope,
 * so ripples spread, reflect and interfere like the real thing. Koi are drawn
 * from a body/fin silhouette that undulates as they swim and bends the water.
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

    let width = 0, height = 0, cols = 0, rows = 0, charW = 8;
    // Simulation grid uses square cells of size `cell` px.
    let cell = 8, simW = 0, simH = 0;
    let cur = new Float32Array(0), prev = new Float32Array(0);
    let fishBuf = new Float32Array(0);
    let fish: Fish[] = [];
    let zones: Zone[] = [];
    let raf = 0, last = 0, visible = true, lastDrop = 0, simClock = 0;
    const SIM_STEP = 1 / 45; // wave steps per second sets how fast ripples travel
    const pointer = { x: -9999, y: -9999, active: false };

    const measureZones = () => {
      const base = canvas.getBoundingClientRect();
      const pad = 36;
      zones = Array.from(canvas.parentElement?.querySelectorAll<HTMLElement>("[data-pond-avoid]") ?? []).map((el) => {
        const b = el.getBoundingClientRect();
        return { l: b.left - base.left - pad, t: b.top - base.top - pad, r: b.right - base.left + pad, b: b.bottom - base.top + pad };
      });
    };

    const spawnFish = () => {
      const small = width < 700;
      const count = small ? 2 : 4;
      fish = Array.from({ length: count }, (_, i) => {
        const length = (small ? 120 : 190) * (0.85 + Math.random() * 0.3);
        const heading = Math.random() * Math.PI * 2;
        return {
          x: width * (0.55 + Math.random() * 0.4),
          y: height * (0.15 + Math.random() * 0.7),
          heading,
          targetHeading: heading,
          speed: 30,
          cruise: 26 + Math.random() * 14,
          length,
          width: length * 0.22,
          phase: Math.random() * 10,
          seed: i * 13.7 + Math.random() * 5,
          nextTurn: 0,
        };
      });
    };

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
      cell = charW;
      simW = Math.ceil(width / cell) + 2;
      simH = Math.ceil(height / cell) + 2;
      cur = new Float32Array(simW * simH);
      prev = new Float32Array(simW * simH);
      fishBuf = new Float32Array(cols * rows);
      measureZones();
      if (fish.length === 0) spawnFish();
    };

    /** Push the water surface down in a soft disc (a drop or a fish's wake). */
    const disturb = (px: number, py: number, radius: number, amount: number) => {
      const cx = px / cell, cy = py / cell, r = radius / cell;
      const x0 = Math.max(1, Math.floor(cx - r)), x1 = Math.min(simW - 2, Math.ceil(cx + r));
      const y0 = Math.max(1, Math.floor(cy - r)), y1 = Math.min(simH - 2, Math.ceil(cy + r));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot(x - cx, y - cy) / r;
          if (d < 1) cur[y * simW + x] -= amount * (0.5 + 0.5 * Math.cos(d * Math.PI));
        }
      }
    };

    const simulate = () => {
      for (let y = 1; y < simH - 1; y++) {
        const row = y * simW;
        for (let x = 1; x < simW - 1; x++) {
          const i = row + x;
          const next = (cur[i - 1] + cur[i + 1] + cur[i - simW] + cur[i + simW]) * 0.5 - prev[i];
          prev[i] = next * DAMPING;
        }
      }
      const tmp = cur; cur = prev; prev = tmp;
    };

    const steerFish = (f: Fish, dt: number, t: number) => {
      // Wander: pick a new gentle heading every few seconds.
      if (t > f.nextTurn) {
        f.targetHeading = f.heading + (Math.random() - 0.5) * 1.6;
        f.nextTurn = t + 2500 + Math.random() * 4000;
      }
      let desired = f.targetHeading;
      let urgency = 0;

      // Keep to the pond, biased toward the open right side.
      const m = f.length * 0.6;
      if (f.x < m || f.x > width - m || f.y < m * 0.6 || f.y > height - m * 0.6) {
        desired = Math.atan2(height * 0.5 - f.y, width * 0.68 - f.x);
        urgency = 0.6;
      }
      // Glide around text.
      for (const z of zones) {
        const nx = clamp(f.x, z.l, z.r), ny = clamp(f.y, z.t, z.b);
        const inside = f.x > z.l && f.x < z.r && f.y > z.t && f.y < z.b;
        const d = inside ? 0 : Math.hypot(f.x - nx, f.y - ny);
        if (d < 110) {
          desired = inside
            ? Math.atan2(f.y - (z.t + z.b) / 2, f.x - (z.l + z.r) / 2)
            : Math.atan2(f.y - ny, f.x - nx);
          urgency = Math.max(urgency, inside ? 1 : 1 - d / 110);
        }
      }
      // Startle away from the pointer.
      let burst = 0;
      if (pointer.active) {
        const d = Math.hypot(f.x - pointer.x, f.y - pointer.y);
        if (d < 180) {
          desired = Math.atan2(f.y - pointer.y, f.x - pointer.x);
          urgency = 1;
          burst = 1 - d / 180;
        }
      }

      // Turn at a limited rate, like a real fish, faster when startled.
      const maxTurn = (0.7 + urgency * 2.2) * dt;
      f.heading += clamp(angleDiff(desired, f.heading), -maxTurn, maxTurn);
      const targetSpeed = f.cruise * (1 + burst * 3.5);
      f.speed += (targetSpeed - f.speed) * Math.min(1, dt * (burst > 0 ? 4 : 0.8));
      f.x += Math.cos(f.heading) * f.speed * dt;
      f.y += Math.sin(f.heading) * f.speed * dt;
      // Tail beat frequency follows speed.
      f.phase += dt * (3 + f.speed * 0.09);
    };

    /** Rasterize each koi into fishBuf as density 0..1, refracted by the water slope. */
    const drawFishField = () => {
      fishBuf.fill(0);
      for (const f of fish) {
        const L = f.length, W = f.width;
        const cosH = Math.cos(f.heading), sinH = Math.sin(f.heading);
        const reach = L * 0.75;
        // Head sits at (f.x, f.y); body extends behind it.
        const cx = f.x - cosH * L * 0.45, cy = f.y - sinH * L * 0.45;
        const c0 = Math.max(0, Math.floor((cx - reach) / charW)), c1 = Math.min(cols - 1, Math.ceil((cx + reach) / charW));
        const r0 = Math.max(0, Math.floor((cy - reach) / LINE_HEIGHT)), r1 = Math.min(rows - 1, Math.ceil((cy + reach) / LINE_HEIGHT));
        const amp = W * 0.55;
        const finFlap = Math.sin(f.phase * 0.6) * 0.25;

        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            let px = c * charW + charW / 2;
            let py = r * LINE_HEIGHT + LINE_HEIGHT / 2;
            // Refraction: water slope shifts what we see underneath.
            const sx = Math.floor(px / cell), sy = Math.floor(py / cell);
            if (sx > 0 && sx < simW - 1 && sy > 0 && sy < simH - 1) {
              const i = sy * simW + sx;
              px += (cur[i + 1] - cur[i - 1]) * 1.2;
              py += (cur[i + simW] - cur[i - simW]) * 1.2;
            }
            // Into fish space: u = distance behind the nose, v = sideways.
            const dx = px - f.x, dy = py - f.y;
            const u = -(dx * cosH + dy * sinH);
            let v = -dx * sinH + dy * cosH;
            const t = u / L;
            if (t < -0.02 || t > 1.08) continue;
            // Travelling body wave, stronger toward the tail.
            v -= amp * t * t * Math.sin(f.phase - t * 5.5);

            let d = 0;
            const half = bodyProfile(t) * W;
            if (t >= 0 && t < 0.78 && Math.abs(v) < half) {
              // Body: solid core, softer edges, with a few lighter koi patches.
              const edge = 1 - Math.abs(v) / half;
              d = 0.62 + Math.sqrt(edge) * 0.38;
              const spot = Math.sin(t * 19 + f.seed) * Math.sin(v * 0.21 + f.seed * 0.7 + t * 7);
              if (spot > 0.4 && t > 0.1) d = 0.55; // patches read as a lighter texture
            } else if (t >= 0.74 && t <= 1.08) {
              // Forked caudal fin: two lobes that splay outward.
              const k = (t - 0.74) / 0.34;
              const spread = W * (0.2 + k * 1.25);
              const notch = W * Math.max(0, (k - 0.45) * 1.1);
              if (Math.abs(v) < spread && Math.abs(v) > notch) d = 0.22 + (1 - k) * 0.12;
            }
            // Pectoral fins just behind the head, gently sculling.
            if (d === 0 && t > 0.16 && t < 0.42) {
              for (const side of [-1, 1]) {
                const fu = (t - 0.24) * L, fv = v - side * W * 1.15;
                const a = 0.75 + side * finFlap;
                const ru = fu * Math.cos(a) + side * fv * Math.sin(a);
                const rv = -fu * Math.sin(a) * side + fv * Math.cos(a);
                if ((ru / (W * 1.0)) ** 2 + (rv / (W * 0.4)) ** 2 < 1) d = 0.22;
              }
            }
            const idx = r * cols + c;
            if (d > fishBuf[idx]) fishBuf[idx] = d;
          }
        }
      }
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const fishTop = FISH_RAMP.length - 1;
      const waterTop = WATER_RAMP.length - 1;
      const waterLines: string[] = [];
      const fishLines: string[] = [];
      for (let r = 0; r < rows; r++) {
        let wl = "", fl = "";
        const sy = Math.floor((r * LINE_HEIGHT + LINE_HEIGHT / 2) / cell);
        for (let c = 0; c < cols; c++) {
          const fd = fishBuf[r * cols + c];
          if (fd > 0) {
            fl += FISH_RAMP[Math.max(1, Math.round(fd * fishTop))];
            wl += " ";
            continue;
          }
          fl += " ";
          const sx = Math.floor((c * charW + charW / 2) / cell);
          let ch = " ";
          if (sx > 0 && sx < simW - 1 && sy > 0 && sy < simH - 1) {
            const i = sy * simW + sx;
            // Light catching the wave faces: slope toward the top-left light.
            const slope = (cur[i - 1] - cur[i + 1]) + (cur[i - simW] - cur[i + simW]);
            const mag = Math.abs(slope) - 0.2; // calm water stays clear
            const lvl = mag <= 0 ? 0 : Math.ceil(clamp(mag * 0.8, 0, 1) * waterTop);
            ch = WATER_RAMP[lvl];
          }
          wl += ch;
        }
        waterLines.push(wl);
        fishLines.push(fl);
      }
      ctx.fillStyle = ink;
      ctx.globalAlpha = 0.55;
      for (let r = 0; r < rows; r++) ctx.fillText(waterLines[r], 0, r * LINE_HEIGHT);
      ctx.globalAlpha = 1;
      for (let r = 0; r < rows; r++) ctx.fillText(fishLines[r], 0, r * LINE_HEIGHT);
    };

    const tick = (dt: number, t: number) => {
      for (const f of fish) {
        steerFish(f, dt, t);
        // A swimming fish gently pushes water aside at its head and tail.
        if (f.speed > f.cruise * 1.6 && Math.random() < dt * 6) disturb(f.x, f.y, f.width * 1.2, 0.6);
      }
      // Occasional raindrop-like ripple keeps the pond alive.
      if (Math.random() < dt * 0.12) disturb(width * (0.5 + Math.random() * 0.5), Math.random() * height, 22, 5);
      simClock += dt;
      while (simClock >= SIM_STEP) { simulate(); simClock -= SIM_STEP; }
      drawFishField();
      render();
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible) { last = t; return; }
      const dt = Math.min((t - (last || t)) / 1000, 0.05);
      last = t;
      tick(dt, t);
    };

    const toLocal = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const inside = (p: { x: number; y: number }) => p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height;
    const onMove = (e: PointerEvent) => {
      const p = toLocal(e);
      if (!inside(p)) { pointer.active = false; return; }
      pointer.x = p.x; pointer.y = p.y; pointer.active = true;
      const now = performance.now();
      if (now - lastDrop > 120) { disturb(p.x, p.y, 16, 1.6); lastDrop = now; }
    };
    const onLeave = () => { pointer.active = false; };
    const onDown = (e: PointerEvent) => {
      const p = toLocal(e);
      if (inside(p)) disturb(p.x, p.y, 28, 9);
    };

    resize();
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(canvas);
    window.addEventListener("resize", resize);

    if (reduced) {
      const t0 = performance.now();
      for (let i = 0; i < 90; i++) for (const f of fish) steerFish(f, 1 / 60, t0 + i * 16);
      drawFishField();
      render();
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
      aria-label="Animated ASCII koi pond. Move the pointer to startle the fish and click to make ripples."
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full select-none opacity-40 [mask-image:linear-gradient(to_right,rgb(0_0_0/0.45),black_70%)] md:opacity-70 md:[mask-image:linear-gradient(to_right,transparent_5%,rgb(0_0_0/0.45)_40%,black_75%)] dark:md:opacity-65"
    />
  );
}
