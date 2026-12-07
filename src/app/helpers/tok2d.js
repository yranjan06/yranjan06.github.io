// Tok's fallback body for browsers without WebGL (graphics acceleration off,
// blocked GPUs). Same line-art look and the same interface as tok3d.js, drawn
// flat on a 2D canvas: turning is faked by squeezing the body and sliding the
// face, so all the guide logic, moods and stunts in tok.js still work.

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
    const ants = [-1, 1].map((side) => ({ side, a: spring(60, 6) }));
    const beat = { ph: 0, amp: 0.4, bias: 0.18 };
    let blinkAt = performance.now() + rand(2500, 5000);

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
                g.beginPath();
                g.moveTo(rx - nx * wid * 0.5, ry - ny * wid * 0.5);
                g.lineTo(tx, ty);
                g.globalAlpha = 0.4;
                shape(null, ink, line * 0.8);
                g.globalAlpha = 1;
            }
        }

        // legs: three a side, springy, tucked when asleep, quick in flight
        const freq = f.flying ? 10 : 2.2;
        const ax = clamp(f.ax / 3000, -1.5, 1.5), ay = clamp(f.ay / 3000, -1.5, 1.5);
        for (const l of legs) {
            const c = Math.sin(t * freq + l.phase);
            const sw = step(l.sw, air ? c * 0.12 + ax * 0.2 * l.side : -0.3, dt);
            const kn = step(l.kn, air ? 0.5 + c * 0.1 - ay * 0.2 : 1.2, dt);
            const hx = l.side * (0.14 + l.i * 0.05) * U * turn, hy = (0.22 + l.i * 0.06) * U;
            const a1 = l.side > 0 ? 0.35 + sw + l.i * 0.25 : Math.PI - 0.35 - sw - l.i * 0.25;
            const kx = hx + Math.cos(a1) * 0.38 * U * turn, ky = hy + Math.sin(a1) * 0.38 * U * 0.6;
            const a2 = Math.PI / 2 - l.side * (0.5 - kn);
            const fx = kx + Math.cos(a2) * 0.42 * U * turn, fy = ky + Math.sin(a2) * 0.42 * U;
            g.beginPath();
            g.moveTo(hx, hy);
            g.lineTo(kx, ky);
            g.lineTo(fx, fy);
            shape(null, ink, line);
        }

        // thruster flame under the belly
        const thrust = f.flying || f.takeoff ? 0.7 + f.speed : air ? 0.2 : 0;
        if (thrust > 0.01) {
            const fl = (0.78 + 0.22 * Math.sin(t * 31) * Math.sin(t * 17 + 1)) * thrust * 0.55 * U;
            g.beginPath();
            g.moveTo(-0.07 * U, 0.42 * U);
            g.lineTo(0, 0.42 * U + fl);
            g.lineTo(0.07 * U, 0.42 * U);
            shape(null, RED, line);
        }

        // thorax and the red core ring
        circle(0, 0.15 * U, [0.3 * U * turn, 0.3 * U]);
        shape(PAPER, ink, line);
        if (!back) {
            circle(sy * 0.12 * U, 0.15 * U, [0.08 * U * turn, 0.08 * U]);
            shape(null, RED, line * 1.4);
        }

        // antennae with red tips, pulled by acceleration
        for (const a of ants) {
            const sway = step(a.a, air ? -ax * 0.4 + Math.sin(t * 1.7 + a.side) * 0.08 + (mood === "angry" ? 0.5 * a.side : 0) : 0.6 * a.side, dt);
            const bx = a.side * 0.16 * U * turn, by = -0.88 * U;
            const tx = bx + (a.side * 0.22 + sway * 0.4) * U * turn, ty = by - (mood === "sad" || !air ? 0.25 : 0.45) * U;
            g.beginPath();
            g.moveTo(bx, by);
            g.quadraticCurveTo(bx + a.side * 0.05 * U, by - 0.25 * U, tx, ty);
            shape(null, ink, line);
            circle(tx, ty, 0.045 * U);
            shape(RED, null);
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
