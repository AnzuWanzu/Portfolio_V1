import { useEffect, useRef } from "react";

const FONT_SIZE = 10;
const LINE_HEIGHT = 11;
// No "=", "-" or "~": the font joins runs of those into ligature bars.
const FISH_RAMP = " .:;ox*%#@";
const WATER_RAMP = " .·:;+*";
const DAMPING = 0.986;

type Point = { x: number; y: number };

type Fish = {
  heading: number;
  turnRate: number;
  targetHeading: number;
  speed: number;
  thrust: number; // 0 = gliding, 1 = kicking
  kickUntil: number;
  nextKick: number;
  length: number;
  width: number;
  phase: number;
  seed: number;
  nextTurn: number;
  goal: Point; // spot in open water the fish is drifting toward
  spine: Point[]; // joints from nose to tail tip, each a fixed distance apart
};

const JOINTS = 18;
const SPAN = 1.08; // spine covers body + tail fin, in body lengths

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
 * from a body/fin silhouette that undulates as they swim. Only the water reacts
 * to the pointer; the fish keep to their own course.
 */
export default function AsciiPond() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (import.meta.env.MODE === "test") return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let width = 0, height = 0, cols = 0, rows = 0, charW = 8;
    // Simulation grid uses square cells of size `cell` px.
    let cell = 8, simW = 0, simH = 0;
    let cur = new Float32Array(0), prev = new Float32Array(0);
    let fishBuf = new Float32Array(0);
    let fish: Fish[] = [];
    let zones: Zone[] = [];
    let raf = 0, last = 0, visible = true, lastDrop = 0, simClock = 0;
    const SIM_STEP = 1 / 45; // wave steps per second sets how fast ripples travel

    const measureZones = () => {
      const base = canvas.getBoundingClientRect();
      const pad = 56;
      zones = Array.from(canvas.parentElement?.querySelectorAll<HTMLElement>("[data-pond-avoid]") ?? []).map((el) => {
        const b = el.getBoundingClientRect();
        return { l: b.left - base.left - pad, t: b.top - base.top - pad, r: b.right - base.left + pad, b: b.bottom - base.top + pad };
      });
    };

    const inZone = (x: number, y: number, pad = 0) => zones.some((z) => x > z.l - pad && x < z.r + pad && y > z.t - pad && y < z.b + pad);

    /** A random spot in open water, optionally within a horizontal slice of the pond. */
    const openPoint = (x0 = 0, x1 = width): Point => {
      const mx = Math.min(120, width * 0.1), my = Math.min(70, height * 0.1);
      const lo = Math.max(mx, x0), hi = Math.max(lo, Math.min(width - mx, x1));
      let p = { x: lo + Math.random() * (hi - lo), y: my + Math.random() * (height - 2 * my) };
      for (let k = 0; k < 40 && inZone(p.x, p.y, 30); k++) {
        p = { x: lo + Math.random() * (hi - lo), y: my + Math.random() * (height - 2 * my) };
      }
      return p;
    };

    /** Pick the next goal far from where the other fish are heading, so they spread across the pond. */
    const pickGoal = (f: Fish) => {
      let best = openPoint(), bestD = -1;
      for (let k = 0; k < 6; k++) {
        const p = openPoint();
        let d = Infinity;
        for (const o of fish) if (o !== f) d = Math.min(d, Math.hypot(o.goal.x - p.x, o.goal.y - p.y), Math.hypot(o.spine[0].x - p.x, o.spine[0].y - p.y));
        if (d > bestD) { bestD = d; best = p; }
      }
      f.goal = best;
    };

    const spawnFish = () => {
      const small = width < 700;
      const count = small ? 2 : 4;
      fish = Array.from({ length: count }, (_, i) => {
        const length = (small ? 100 : 190) * (0.85 + Math.random() * 0.3);
        const heading = Math.random() * Math.PI * 2;
        // Each fish starts in its own slice of the pond, left to right.
        const start = openPoint((width * i) / count, (width * (i + 1)) / count);
        const x = start.x, y = start.y;
        const seg = (length * SPAN) / (JOINTS - 1);
        return {
          heading,
          turnRate: 0,
          targetHeading: heading,
          speed: 20,
          thrust: 0,
          kickUntil: 0,
          nextKick: performance.now() + Math.random() * 1500,
          length,
          width: length * 0.22,
          phase: Math.random() * 10,
          seed: i * 13.7 + Math.random() * 5,
          nextTurn: 0,
          goal: start,
          spine: Array.from({ length: JOINTS }, (_, j) => ({
            x: x - Math.cos(heading) * seg * j,
            y: y - Math.sin(heading) * seg * j,
          })),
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
      const head = f.spine[0];
      // Wander between spots in open water anywhere in the pond, with a little meander.
      if (t > f.nextTurn || Math.hypot(f.goal.x - head.x, f.goal.y - head.y) < f.length * 0.8) {
        pickGoal(f);
        f.targetHeading = (Math.random() - 0.5) * 0.9;
        f.nextTurn = t + 6000 + Math.random() * 6000;
      }
      let desired = Math.atan2(f.goal.y - head.y, f.goal.x - head.x) + f.targetHeading * Math.sin(t / 1700 + f.seed);
      let urgency = 0;

      // Keep to the pond.
      const m = f.length * 0.7;
      if (head.x < m || head.x > width - m || head.y < m * 0.6 || head.y > height - m * 0.6) {
        desired = Math.atan2(f.goal.y - head.y, f.goal.x - head.x);
        urgency = 0.7;
      }
      // Glide around text.
      for (const z of zones) {
        const nx = clamp(head.x, z.l, z.r), ny = clamp(head.y, z.t, z.b);
        const inside = head.x > z.l && head.x < z.r && head.y > z.t && head.y < z.b;
        const d = inside ? 0 : Math.hypot(head.x - nx, head.y - ny);
        if (d < 70) {
          desired = inside
            ? Math.atan2(head.y - (z.t + z.b) / 2, head.x - (z.l + z.r) / 2)
            : Math.atan2(head.y - ny, head.x - nx);
          urgency = Math.max(urgency, inside ? 1 : 1 - d / 70);
        }
      }

      // Give other koi room: steer away from any part of another fish just ahead of this one.
      const ahead = { x: head.x + Math.cos(f.heading) * f.length * 0.35, y: head.y + Math.sin(f.heading) * f.length * 0.35 };
      for (const o of fish) {
        if (o === f) continue;
        const safe = (f.length + o.length) * 0.42;
        for (let j = 0; j < JOINTS; j += 3) {
          const q = o.spine[j];
          const d = Math.min(Math.hypot(ahead.x - q.x, ahead.y - q.y), Math.hypot(head.x - q.x, head.y - q.y));
          if (d < safe) {
            const push = 1 - d / safe;
            if (push > urgency * 0.8) {
              desired = Math.atan2(head.y - q.y, head.x - q.x);
              urgency = Math.max(urgency, push * 1.2);
            }
          }
        }
      }

      // Kick and glide: a few strong tail beats, then coast while drag slows the fish.
      if (t > f.nextKick) {
        f.kickUntil = t + 500 + Math.random() * 700 + urgency * 400;
        f.nextKick = f.kickUntil + 1200 + Math.random() * 2200 - urgency * 800;
      }
      const kicking = t < f.kickUntil ? 1 : 0;
      f.thrust += (kicking - f.thrust) * Math.min(1, dt * 4);
      f.speed += (f.thrust * 70 - f.speed * 0.75) * dt;
      f.speed = Math.max(f.speed, 6);

      // Turning eases in and out, and is easier while moving.
      const want = clamp(angleDiff(desired, f.heading) * (0.9 + urgency), -1.1, 1.1);
      f.turnRate += (want - f.turnRate) * Math.min(1, dt * 1.8);
      f.heading += f.turnRate * dt * clamp(f.speed / 30, 0.35, 1.3);

      head.x += Math.cos(f.heading) * f.speed * dt;
      head.y += Math.sin(f.heading) * f.speed * dt;

      // The rest of the body follows the head's path, so it bends through turns.
      const seg = (f.length * SPAN) / (JOINTS - 1);
      for (let j = 1; j < JOINTS; j++) {
        const a = f.spine[j - 1], b = f.spine[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1;
        b.x = a.x + (dx / d) * seg;
        b.y = a.y + (dy / d) * seg;
      }
      // Tail beats fast when kicking, slows to a lazy sway while gliding.
      f.phase += dt * (1.6 + f.thrust * 7);
    };

    /** Rasterize each koi into fishBuf as density 0..1. */
    const drawFishField = () => {
      fishBuf.fill(0);
      const pts: Point[] = Array.from({ length: JOINTS }, () => ({ x: 0, y: 0 }));
      for (const f of fish) {
        const L = f.length, W = f.width;
        const segLen = (L * SPAN) / (JOINTS - 1);
        // Undulate the spine: a wave travels from head to tail, growing toward the tail.
        const amp = W * (0.12 + f.thrust * 0.3);
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let j = 0; j < JOINTS; j++) {
          const a = f.spine[Math.max(0, j - 1)], b = f.spine[Math.min(JOINTS - 1, j + 1)];
          const tx = b.x - a.x, ty = b.y - a.y;
          const tl = Math.hypot(tx, ty) || 1;
          const u = (j / (JOINTS - 1)) * SPAN;
          const off = amp * (0.08 + u * u) * Math.sin(f.phase - u * 6);
          pts[j].x = f.spine[j].x + (-ty / tl) * off;
          pts[j].y = f.spine[j].y + (tx / tl) * off;
          minX = Math.min(minX, pts[j].x); maxX = Math.max(maxX, pts[j].x);
          minY = Math.min(minY, pts[j].y); maxY = Math.max(maxY, pts[j].y);
        }
        const pad = W * 1.6;
        const c0 = Math.max(0, Math.floor((minX - pad) / charW)), c1 = Math.min(cols - 1, Math.ceil((maxX + pad) / charW));
        const r0 = Math.max(0, Math.floor((minY - pad) / LINE_HEIGHT)), r1 = Math.min(rows - 1, Math.ceil((maxY + pad) / LINE_HEIGHT));
        const finFlap = Math.sin(f.phase * 0.5) * 0.2 + (1 - f.thrust) * 0.25;

        for (let r = r0; r <= r1; r++) {
          const py = r * LINE_HEIGHT + LINE_HEIGHT / 2;
          for (let c = c0; c <= c1; c++) {
            const px = c * charW + charW / 2;
            // Closest point on the spine gives t (along the body) and v (sideways).
            let best = Infinity, t = 0, v = 0;
            for (let j = 0; j < JOINTS - 1; j++) {
              const a = pts[j], b = pts[j + 1];
              const ex = b.x - a.x, ey = b.y - a.y;
              const el2 = ex * ex + ey * ey || 1;
              const raw = ((px - a.x) * ex + (py - a.y) * ey) / el2;
              // Only the nose may extend past its segment (for the rounded head).
              const k = j === 0 && raw < 0 ? raw : clamp(raw, 0, 1);
              const qx = a.x + ex * k, qy = a.y + ey * k;
              const d2 = (px - qx) ** 2 + (py - qy) ** 2;
              if (d2 < best) {
                best = d2;
                t = j === JOINTS - 2 && raw > 1 ? Infinity : ((j + k) * segLen) / L;
                const side = ex * (py - a.y) - ey * (px - a.x);
                v = side < 0 ? -Math.sqrt(d2) : Math.sqrt(d2);
              }
            }
            if (!(t >= -0.02 && t <= SPAN)) continue;

            let d = 0;
            const half = bodyProfile(t) * W;
            if (t >= 0 && t < 0.78 && Math.abs(v) < half) {
              // Body: solid core, softer edges, with lighter koi patches.
              const edge = 1 - Math.abs(v) / half;
              d = 0.62 + Math.sqrt(edge) * 0.38;
              const spot = Math.sin(t * 19 + f.seed) * Math.sin(v * 0.21 + f.seed * 0.7 + t * 7);
              if (spot > 0.4 && t > 0.1) d = 0.55;
            } else if (t >= 0.74) {
              // Forked caudal fin: two lobes that splay outward.
              const k = (t - 0.74) / (SPAN - 0.74);
              const spread = W * (0.2 + k * 1.25);
              const notch = W * Math.max(0, (k - 0.45) * 1.1);
              if (Math.abs(v) < spread && Math.abs(v) > notch) d = 0.22 + (1 - k) * 0.12;
            }
            // Pectoral fins behind the head: tucked while kicking, spread while gliding.
            if (d === 0 && t > 0.14 && t < 0.45) {
              for (const side of [-1, 1]) {
                const fu = (t - 0.24) * L, fv = v - side * W * 1.1;
                const a = 0.55 + finFlap;
                const ru = fu * Math.cos(a) + side * fv * Math.sin(a);
                const rv = -fu * Math.sin(a) * side + fv * Math.cos(a);
                if ((ru / W) ** 2 + (rv / (W * 0.38)) ** 2 < 1) d = 0.22;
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
            const mag = Math.abs(slope) - 0.16; // calm water stays clear
            const lvl = mag <= 0 ? 0 : Math.ceil(clamp(mag * 0.8, 0, 1) * waterTop);
            ch = WATER_RAMP[lvl];
          }
          wl += ch;
        }
        waterLines.push(wl);
        fishLines.push(fl);
      }
      // Read the theme colour every frame so a light/dark switch takes effect immediately.
      ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#0a0a0a";
      // Thin glyphs on a light page need more weight to read than light-on-dark.
      const dark = document.documentElement.dataset.theme === "dark";
      ctx.globalAlpha = dark ? 0.6 : 0.95;
      for (let r = 0; r < rows; r++) ctx.fillText(waterLines[r], 0, r * LINE_HEIGHT);
      ctx.globalAlpha = 1;
      for (let r = 0; r < rows; r++) ctx.fillText(fishLines[r], 0, r * LINE_HEIGHT);
    };

    let lastMeasure = 0;
    const tick = (dt: number, t: number) => {
      // Text can reflow after web fonts load, so keep the no-swim zones fresh.
      if (t - lastMeasure > 1500) { measureZones(); lastMeasure = t; }
      for (const f of fish) {
        steerFish(f, dt, t);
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
      if (!inside(p)) return;
      const now = performance.now();
      if (now - lastDrop > 120) { disturb(p.x, p.y, 16, 1.6); lastDrop = now; }
    };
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
      raf = requestAnimationFrame(loop);
    }

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="Animated ASCII koi pond. Move the pointer or click to make ripples."
      className="pointer-events-none absolute inset-0 -z-10 h-full w-full select-none opacity-30 md:opacity-90 md:[mask-image:linear-gradient(to_right,transparent_5%,rgb(0_0_0/0.45)_40%,black_75%)] dark:md:opacity-65"
    />
  );
}
