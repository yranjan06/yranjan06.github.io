// Tok's fallback body for browsers without WebGL (graphics acceleration off,
// blocked GPUs). Same line-art look and the same interface as tok3d.js, drawn
// flat on a 2D canvas: wings, curved needle antennae, gyro rings, the abdomen
// pod and six mechanical legs with needle thrusters. Turning is faked by
// squeezing the body and sliding the face, so all the guide logic, moods and
// stunts in tok.js still work.

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rand = (a, b) => a + Math.random() * (b - a);
const spring = (k, c) => ({ x: 0, v: 0, k, c });
function step(sp, target, dt) {
    sp.v += (sp.k * (target - sp.x) - sp.c * sp.v) * dt;
    sp.x += sp.v * dt;
    return sp.x;
}

export function createBody(canvas, theme) {
    const g = canvas.getContext("2d");
    if (!g) throw new Error("no 2d canvas");
    const { paper: PAPER, line: LINE, red: RED, white: WHITE } = theme;
    let size = 300, dpr = 1;

    const legs = [];
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) legs.push({ side, i, sw: spring(70, 7), kn: spring(80, 8), phase: rand(0, 6) });
    const ants = [-1, 1].map((side) => ({ side, a: spring(60, 6), pingAt: performance.now() + rand(300, 1800) }));
    const beat = { ph: 0, amp: 0.4, bias: 0.18 };
    let blinkAt = performance.now() + rand(2500, 5000);
    let gyroPh = 0; // the rings around the core

    function resize(px, ratio) {
        size = px;
        dpr = ratio;
        canvas.width = Math.round(px * ratio);
        canvas.height = Math.round(px * ratio);
    }
    function kick(power) {
        for (const l of legs) { l.sw.v += rand(-1, 1) * power * 10; l.kn.v += rand(-1, 1) * power * 10; }
        for (const a of ants) a.a.v += rand(-1, 1) * power * 14;
    }

    const shape = (fill, stroke, w = 1) => {
        if (fill) { g.fillStyle = fill; g.fill(); }
        if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
    };
    const circle = (x, y, r) => { g.beginPath(); g.ellipse(x, y, Math.abs(r[0] ?? r), Math.abs(r[1] ?? r), 0, 0, Math.PI * 2); };

    // the LED face, in red pixels like the 3D one
    function eyes(mood, cx, cy, s, blink, gaze) {
        g.fillStyle = RED;
        g.strokeStyle = RED;
        g.lineWidth = Math.max(1.5, s * 0.045);
        g.lineCap = "round";
        const ex = s * 0.15, gx = gaze * s * 0.05;
        for (const side of [-1, 1]) {
            const x = cx + side * ex + gx, y = cy;
            const p = s * 0.055;
            g.beginPath();
            if (blink || mood === "sleep" || mood === "sleepy") { g.moveTo(x - p, y); g.lineTo(x + p, y); g.stroke(); }
            else if (mood === "happy" || mood === "excited") { g.moveTo(x - p, y + p * 0.5); g.lineTo(x, y - p * 0.6); g.lineTo(x + p, y + p * 0.5); g.stroke(); }
            else if (mood === "sad") { g.moveTo(x - p, y - p * 0.4); g.lineTo(x, y + p * 0.5); g.lineTo(x + p, y - p * 0.4); g.stroke(); }
            else if (mood === "angry") { g.moveTo(x - p * side, y - p); g.lineTo(x + p * side, y); g.lineTo(x - p * side, y + p * 0.6); g.closePath(); g.fill(); }
            else if (mood === "dizzy") { g.moveTo(x - p, y - p); g.lineTo(x + p, y + p); g.moveTo(x + p, y - p); g.lineTo(x - p, y + p); g.stroke(); }
            else if (mood === "surprised") { circle(x, y, p * 1.1); g.stroke(); }
            else if (mood === "in_love") {
                g.moveTo(x, y + p); g.lineTo(x - p, y - p * 0.1); g.arc(x - p * 0.5, y - p * 0.3, p * 0.5, Math.PI, 0);
                g.arc(x + p * 0.5, y - p * 0.3, p * 0.5, Math.PI, 0); g.closePath(); g.fill();
            } else if (mood === "confused") { const r = side < 0 ? p * 1.1 : p * 0.6; g.rect(x - r, y - r, r * 2, r * 2); g.fill(); }
            else if (mood === "thinking") { g.rect(x - p * 0.7 - p * 0.4, y - p * 1.1, p * 1.4, p * 1.4); g.fill(); }
            else { g.rect(x - p * 0.7, y - p, p * 1.4, p * 2); g.fill(); }
        }
    }

    // f: the same frame data tok3d.js gets
    function update(f) {
        const { dt, t } = f;
        const W = canvas.width, H = canvas.height;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, W, H);
        const mood = f.mood || "neutral";
        const air = !f.sleep;
        // one world unit, like the 3D camera's view of the body
        const U = (W / 6.18) * f.scale;
        const q = clamp(f.squash || 0, -0.3, 0.35);
        const cy = Math.cos(f.yaw), sy = Math.sin(f.yaw);
        const turn = 0.45 + 0.55 * Math.abs(cy); // how wide it looks from here
        const side = Math.abs(sy); // how side-on it is
        const back = cy < -0.15; // facing away: no face
        const line = Math.max(1, dpr * 1.1);
        const ink = f.lit > 0.3 ? WHITE : LINE;

        g.translate(W / 2, H * 0.47 + Math.sin(f.pitch) * U * 0.2);
        g.rotate(f.roll);
        g.scale(1 + q * 0.5, 1 - q);
        g.lineJoin = "round";
        g.lineCap = "round";

        // wings: two pairs beating on one phase, folded back when asleep
        let rate, amp, bias;
        if (!air) { rate = 0; amp = 0; bias = -0.5; }
        else if (f.flying || f.takeoff) { rate = 40; amp = 0.55; bias = 0.15; }
        else { rate = mood === "angry" || mood === "excited" ? 30 : f.purr ? 9 : 18; amp = f.purr ? 0.18 : 0.35; bias = mood === "surprised" ? 0.55 : mood === "sad" ? 0.02 : 0.18; }
        beat.ph += rate * dt;
        beat.amp += (amp - beat.amp) * Math.min(1, dt * 7);
        beat.bias += (bias - beat.bias) * Math.min(1, dt * 7);
        for (const j of [1, 0]) {
            const len = (j ? 1.25 : 1.9) * U, wid = (j ? 0.16 : 0.22) * U;
            const ang = beat.bias + Math.sin(beat.ph + j * Math.PI) * beat.amp - (j ? 0.35 : 0);
            for (const side of [-1, 1]) {
                const rx = side * 0.12 * U * turn, ry = -0.05 * U;
                const tx = rx + side * Math.cos(ang) * len * turn, ty = ry - Math.sin(ang) * len;
                const nx = -(ty - ry) / len, ny = (tx - rx) / len;
                g.beginPath();
                g.moveTo(rx, ry);
                g.lineTo(tx + nx * wid * 0.3, ty + ny * wid * 0.3);
                g.lineTo(tx - nx * wid * 0.15, ty - ny * wid * 0.15);
                g.lineTo(rx - nx * wid, ry - ny * wid);
                g.closePath();
                g.globalAlpha = 0.7;
                shape(PAPER, null);
                g.globalAlpha = 1;
                shape(null, ink, line);
                // panel line along the blade
                const px0 = rx - nx * wid * 0.5, py0 = ry - ny * wid * 0.5;
                g.beginPath();
                g.moveTo(px0, py0);
                g.lineTo(tx, ty);
                g.globalAlpha = 0.4;
                shape(null, ink, line * 0.8);
                g.globalAlpha = 1;
                // power pulse: a red dash running root to tip along it in flight
                if (air && (f.flying || f.takeoff)) {
                    const u = (t * 1.5 + j * 0.5 + (side > 0 ? 0.25 : 0)) % 1, u2 = Math.min(1, u + 0.14);
                    g.beginPath();
                    g.moveTo(px0 + (tx - px0) * u, py0 + (ty - py0) * u);
                    g.lineTo(px0 + (tx - px0) * u2, py0 + (ty - py0) * u2);
                    g.globalAlpha = Math.sin(Math.PI * u) * 0.95;
                    shape(null, RED, line * 1.4);
                    g.globalAlpha = 1;
                }
            }
        }

        // legs: six long mechanical legs, hanging out and down; collar bands,
        // a coil at each knee, needle tips; swept back in flight
        const freq = f.flying ? 10 : 2.2;
        const ax = clamp(f.ax / 3000, -1.5, 1.5), ay = clamp(f.ay / 3000, -1.5, 1.5);
        const fly = f.flying || f.takeoff;
        const tick = (x, y, nx, ny, w) => { g.beginPath(); g.moveTo(x + nx * w, y + ny * w); g.lineTo(x - nx * w, y - ny * w); shape(null, ink, line); };
        for (const l of legs) {
            const c = Math.sin(t * freq + l.phase);
            const sw = step(l.sw, !air ? -0.6 : fly ? 0.9 + f.speed * 0.3 : 0.25 + c * 0.06 - ay * 0.15, dt);
            const kn = step(l.kn, !air ? 1.5 : fly ? 0.35 : 0.9 + c * 0.08 + ax * 0.1 * l.side, dt);
            const hx = l.side * (0.17 + l.i * 0.03) * U * turn, hy = (0.18 + l.i * 0.05) * U;
            // thigh: out to the side and a bit down (back legs lower); swept up and back in flight
            const a1 = l.side > 0 ? sw + l.i * 0.22 : Math.PI - sw - l.i * 0.22;
            const kx = hx + Math.cos(a1) * 0.44 * U * turn, ky = hy + Math.sin(a1) * 0.44 * U * 0.7;
            // shin: bends down from the knee
            const a2 = l.side > 0 ? a1 + kn : a1 - kn;
            const fx = kx + Math.cos(a2) * 0.46 * U * turn, fy = ky + Math.sin(a2) * 0.46 * U;
            const ux = Math.cos(a2), uy = Math.sin(a2);
            g.beginPath();
            g.moveTo(hx, hy);
            g.lineTo(kx, ky);
            g.lineTo(fx, fy);
            shape(null, ink, line * 1.2);
            // needle tip, with a thruster: red ring at the base, a jet out of the point
            const nx2 = fx + ux * 0.24 * U * turn, ny2 = fy + uy * 0.24 * U;
            g.beginPath();
            g.moveTo(fx, fy);
            g.lineTo(nx2, ny2);
            shape(null, ink, line * 0.7);
            circle(fx, fy, 0.026 * U);
            shape(null, RED, line);
            const jetP = fly ? 0.7 + f.speed : air ? 0.22 : 0;
            if (jetP > 0.01) {
                const fl = (0.7 + 0.3 * Math.sin(t * 29 + l.phase)) * jetP * 0.3 * U;
                g.beginPath();
                g.moveTo(nx2 - uy * 0.025 * U, ny2 + ux * 0.025 * U);
                g.lineTo(nx2 + ux * fl, ny2 + uy * fl);
                g.lineTo(nx2 + uy * 0.025 * U, ny2 - ux * 0.025 * U);
                shape(null, RED, line);
            }
            // collar bands, and a little coil spring at the knee
            const t1x = Math.cos(a1), t1y = Math.sin(a1);
            tick(hx + t1x * 0.08 * U, hy + t1y * 0.06 * U, -t1y, t1x, 0.04 * U);
            for (let k = 0; k < 4; k++) tick(hx + (kx - hx) * (0.7 + k * 0.07), hy + (ky - hy) * (0.7 + k * 0.07), -t1y, t1x, 0.035 * U);
            tick(kx + ux * 0.07 * U, ky + uy * 0.07 * U, -uy, ux, 0.032 * U);
            circle(kx, ky, 0.04 * U);
            shape(PAPER, ink, line);
        }

        // abdomen: a ribbed pod behind the thorax; side-on it sticks out the back
        {
            const ax0 = -sy * 0.62 * U, ay0 = 0.02 * U - turn * 0.1 * U;
            const rw = (0.21 * turn + 0.32 * side) * U, rh = 0.18 * U;
            g.save();
            g.translate(ax0, ay0);
            g.rotate(-sy * 0.25);
            circle(0, 0, rw, rh);
            shape(PAPER, ink, line);
            g.globalAlpha = 0.45;
            for (const k of [-0.55, -0.18, 0.18, 0.55]) {
                const x = k * rw, hh = rh * Math.sqrt(1 - k * k);
                g.beginPath();
                g.ellipse(x, 0, Math.max(1, rw * 0.06 * side + 1), hh, 0, 0, Math.PI * 2);
                shape(null, ink, line * 0.8);
            }
            g.globalAlpha = 1;
            g.restore();
        }

        // thorax and the red core ring
        circle(0, 0.15 * U, [0.3 * U * turn, 0.3 * U]);
        shape(PAPER, ink, line);
        if (!back) {
            circle(sy * 0.12 * U, 0.15 * U, [0.08 * U * turn, 0.08 * U]);
            shape(null, RED, line * 1.4);
            // gyro: two thin rings tumbling around the core, fast in flight
            gyroPh += (f.sleep ? 0.4 : f.flying || f.takeoff ? 9 + f.speed * 9 : mood === "excited" ? 8 : 1.8) * dt;
            for (const [r, k, tilt] of [[0.125, 1, 0.5], [0.155, 1.3, -0.8]]) {
                g.beginPath();
                g.ellipse(sy * 0.12 * U, 0.15 * U, Math.max(0.5, Math.abs(Math.cos(gyroPh * k)) * r * U * turn), r * U, tilt, 0, Math.PI * 2);
                shape(null, ink, line * 0.8);
            }
        }

        // antennae: long, with sharp bright red tips that send out a signal pulse
        for (const a of ants) {
            const sway = step(a.a, air ? -ax * 0.4 + Math.sin(t * 1.7 + a.side) * 0.08 + (mood === "angry" ? 0.5 * a.side : 0) : 0.6 * a.side, dt);
            const bx = a.side * 0.16 * U * turn, by = -0.88 * U;
            const len = mood === "sad" || !air ? 0.5 : 0.86;
            // one smooth curve from the base to the point: the first half is the
            // shaft, the rest is the red needle, tapering along the same curve
            const tx = bx + (a.side * 0.3 + sway * 0.5) * U * turn, ty = by - len * U;
            const cx = bx + (a.side * 0.04 + sway * 0.1) * U * turn, cy = by - len * 0.6 * U;
            const at = (u) => [(1 - u) * (1 - u) * bx + 2 * u * (1 - u) * cx + u * u * tx, (1 - u) * (1 - u) * by + 2 * u * (1 - u) * cy + u * u * ty];
            g.beginPath();
            for (let k = 0; k <= 10; k++) {
                const [x, y] = at((k / 10) * 0.5);
                if (k) g.lineTo(x, y); else g.moveTo(x, y);
            }
            shape(null, ink, line);
            const w = 0.014 * U;
            const left = [], right = [];
            for (let k = 0; k <= 12; k++) {
                const u = 0.5 + (k / 12) * 0.5;
                const [x, y] = at(u), [x2, y2] = at(Math.min(1, u + 0.01));
                const dl = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / dl, ny = (x2 - x) / dl, ww = w * (1 - (u - 0.5) / 0.5);
                left.push([x + nx * ww, y + ny * ww]);
                right.push([x - nx * ww, y - ny * ww]);
            }
            g.beginPath();
            [...left, ...right.reverse()].forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
            g.closePath();
            shape(RED, null);
            // the bright point, and a ring pulsing out of it now and then
            const glow = air ? 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.6 + a.side * 1.5)) : 0.2;
            g.globalAlpha = glow;
            circle(tx, ty, 0.03 * U);
            shape(RED, null);
            const age = (performance.now() - a.pingAt) / 900;
            if (air && age >= 0 && age < 1) {
                g.globalAlpha = (1 - age) * 0.85;
                circle(tx, ty, (0.03 + age * 0.2) * U);
                shape(null, RED, line);
            } else if (age >= 1) a.pingAt = performance.now() + (mood === "thinking" || mood === "excited" ? rand(150, 500) : rand(900, 2200));
            g.globalAlpha = 1;
        }

        // helmet and the LED screen
        circle(0, -0.45 * U, [0.5 * U * turn, 0.5 * U]);
        shape(PAPER, ink, line);
        if (!back) {
            const fx = sy * 0.2 * U + f.gazeX * 0.03 * U, fy = -0.45 * U + Math.sin(f.pitch) * 0.1 * U;
            const sw = 0.62 * U * (0.35 + 0.65 * Math.abs(cy)), sh = 0.34 * U;
            g.beginPath();
            if (g.roundRect) g.roundRect(fx - sw / 2, fy - sh / 2, sw, sh, sh * 0.35);
            else g.rect(fx - sw / 2, fy - sh / 2, sw, sh);
            g.globalAlpha = f.sleep ? 0.55 : 1;
            shape(null, RED, line * 0.8);
            const now = performance.now();
            let blink = false;
            if ((mood === "neutral" || mood === "happy" || mood === "") && now > blinkAt) {
                if (now - blinkAt < 140) blink = true;
                else blinkAt = now + rand(2500, 6000);
            }
            eyes(f.sleep ? "sleep" : mood, fx, fy, U * turn, blink, f.gazeX);
            g.globalAlpha = 1;
        } else {
            // its back: a panel seam
            g.beginPath();
            g.moveTo(0, -0.85 * U);
            g.lineTo(0, -0.05 * U);
            g.globalAlpha = 0.5;
            shape(null, ink, line);
            g.globalAlpha = 1;
        }
    }

    return { update, resize, kick, setMood() {} };
}
export const flat = true;
