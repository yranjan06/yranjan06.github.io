// Tok's 3D body, built from Ranjan's "Robo Digital Assistant" design sheet and
// rendered with three.js into a small transparent canvas that travels with it.
// Loaded lazily by helpers/tok.js, so three.js never blocks the first paint.
//
// Look: drawn like the site's isometric line diagrams: background-coloured
// fills, thin gray outlines that "boil" a little like hand-drawn animation,
// and red only for the focal LED face grid and small accents. A round helmet with an LED
// face screen (pixel expressions: happy, excited, in_love, thinking, sleepy,
// angry, confused, sad, plus neutral, surprised, dizzy), headphone pods with
// red rings, antennae with red spike tips, two pairs of long angular
// ornithopter wings with panel lines, six legs ending in red claw spikes, a
// and a thruster spike under the body that burns in flight.
//
// Motion: tok.js drives the root (yaw, pitch, roll, depth scale) with
// springs. Here every limb has its own procedural cycle plus its own damped
// spring reacting to the body's acceleration, so nothing is ever rigid.
import {
    WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh,
    SphereGeometry, CylinderGeometry, TorusGeometry, ConeGeometry, CircleGeometry, PlaneGeometry,
    ShapeGeometry, Shape, EdgesGeometry, LineSegments, LineBasicMaterial,
    MeshBasicMaterial, SpriteMaterial, Sprite, BufferGeometry, Float32BufferAttribute,
    CanvasTexture, AdditiveBlending, DoubleSide, BackSide, SRGBColorSpace, Vector3, Color,
    NearestFilter,
} from "three";

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// ---------- textures ----------
function canvasTex(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
}

function glowTex(color) {
    return canvasTex(128, 128, (g, s) => {
        const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        r.addColorStop(0, color);
        r.addColorStop(0.25, color.replace(/[\d.]+\)$/, ".5)"));
        r.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, s, s);
    });
}

// LED face: pixel bitmaps per eye, drawn on a 20 x 10 cell grid
const EYES = {
    neutral: [".##.", "####", "####", "####", ".##."],
    blink: ["....", "....", "####", "....", "...."],
    happy: [".###.", "##.##", "#...#", ".....", "....."],
    excited: ["#....", ".##..", "...##", ".##..", "#...."],
    angry: ["#....", ".##..", "...##", ".##..", "#...."],
    in_love: [".#.#.", "#####", "#####", ".###.", "..#.."],
    thinking: [".....", ".....", "#####", ".....", "....."],
    sleepy: [".....", ".....", "#...#", "##.##", ".###."],
    confused: [".###.", "#...#", "#...#", "#...#", ".###."],
    surprised: [".###.", "#...#", "#...#", "#...#", ".###."],
    sad: [".....", ".##..", ".##..", ".....", "....."],
    dizzy: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
};
const RED_EYES = new Set(["angry", "in_love", "thinking"]);
// moods tok.js uses that map onto the sheet's names
const ALIAS = { sleep: "sleepy", "": "neutral" };

function faceTex(kind, red) {
    const map = EYES[kind] || EYES.neutral;
    const t = canvasTex(320, 160, (g, W, H) => {
        const cell = 16; // 20 x 10 grid, drawn like the red die on the GPU diagram
        g.strokeStyle = red.replace(/^rgb\(/, "rgba(").replace(/\)$/, ",.5)");
        g.lineWidth = 1;
        for (let x = 0; x <= W; x += cell) { g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, H); g.stroke(); }
        for (let y = 0; y <= H; y += cell) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(W, y + 0.5); g.stroke(); }
        g.fillStyle = red;
        g.shadowColor = red;
        g.shadowBlur = 4;
        const rows = map.length, cols = map[0].length;
        [[6.2, -1], [13.8, 1]].forEach(([cx, side]) => {
            for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                    // the right eye mirrors chevrons so they point inward (> <)
                    const src = side > 0 && (kind === "excited" || kind === "angry") ? map[r][cols - 1 - c] : map[r][c];
                    if (src !== "#") continue;
                    const x = Math.round((cx - cols / 2 + c)) * cell, y = Math.round(5 - rows / 2 + r) * cell;
                    g.fillRect(x + 2, y + 2, cell - 3, cell - 3);
                }
            }
        });
    });
    t.magFilter = NearestFilter;
    return t;
}

// ---------- geometry helpers ----------
function rodX(len, r0, r1, mat) {
    const g = new CylinderGeometry(r1, r0, len, 14);
    g.rotateZ(-Math.PI / 2);
    g.translate(len / 2, 0, 0);
    return new Mesh(g, mat);
}
function rodY(len, r0, r1, mat) {
    const g = new CylinderGeometry(r1, r0, len, 12);
    g.translate(0, len / 2, 0);
    return new Mesh(g, mat);
}
const Z = new Vector3(0, 0, 1);
const face = (obj, dir) => obj.quaternion.setFromUnitVectors(Z, dir.clone().normalize());
const ball = (r, mat, seg = 24) => new Mesh(new SphereGeometry(r, seg, Math.round(seg * 0.75)), mat);
function spike(len, r, mat) {
    // a cone pointing along +x from the local origin
    const g = new ConeGeometry(r, len, 10);
    g.rotateZ(-Math.PI / 2);
    g.translate(len / 2, 0, 0);
    return new Mesh(g, mat);
}

const spring = (k, c, x = 0) => ({ x, v: 0, k, c });
function step(sp, target, dt) {
    sp.v += (sp.k * (target - sp.x) - sp.c * sp.v) * dt;
    sp.x += sp.v * dt;
    return sp.x;
}

// theme: { paper, line, red, white } as css colour strings from the page
export function createBody(canvas, theme) {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = SRGBColorSpace;

    const scene = new Scene();

    // looking down about 18 degrees, so the wings show their faces
    const camera = new PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 3.65, 10.94);
    camera.lookAt(0, 0.3, 0);

    const RED = new Color(theme.red);
    const WHITE = new Color(theme.white);
    const redRGBA = theme.red.replace(/^rgb\(/, "rgba(").replace(/\)$/, ",1)");
    // ---------- materials: the site's isometric line drawings ----------
    // Like the GPU diagram: every part is filled with the page background and
    // drawn with thin gray lines; red is kept for the focal point (the LED
    // face grid) and a few small accents. No lighting, no gloss.
    const PAPER = new Color(theme.paper);
    const LINE = new Color(theme.line);
    const armour = (lift) => {
        const m = new MeshBasicMaterial({ color: PAPER.clone().lerp(WHITE, lift), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
        m.userData.solid = true;
        return m;
    };
    const black = armour(0.006);
    const plate = armour(0.0);
    const screenMat = new MeshBasicMaterial({ color: PAPER });
    const red = new MeshBasicMaterial({ color: RED, toneMapped: false });
    const ink = new MeshBasicMaterial({ color: LINE }); // small solid details drawn in line colour
    const neon = new MeshBasicMaterial({ color: LINE, side: BackSide, transparent: true, opacity: 0.85 });
    const edgeMat = new LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.5 });
    const glowRed = new SpriteMaterial({ map: glowTex(redRGBA), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 });
    const flameMat = new MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.75, wireframe: true, depthWrite: false, toneMapped: false });
    const wingMat = new MeshBasicMaterial({ color: PAPER, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false });
    const wingLine = new LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.95 });
    const panelLine = new LineBasicMaterial({ color: LINE, transparent: true, opacity: 0.35 });

    // each glow gets its own material so its opacity can change on its own
    const glow = (size) => {
        const s = new Sprite(glowRed.clone());
        s.scale.set(size, size, 1);
        return s;
    };

    // ---------- skeleton ----------
    const root = new Group(); // yaw / pitch / roll / depth come from tok.js
    root.rotation.order = "YXZ";
    const body = new Group();
    body.position.y = -0.2;
    root.add(body);
    scene.add(root);

    // thorax: compact armoured body with a red core ring on the chest
    const thorax = ball(0.3, black, 32);
    thorax.scale.set(1, 0.9, 1.12);
    body.add(thorax);
    const chestRing = new Mesh(new TorusGeometry(0.09, 0.018, 10, 32), red);
    chestRing.position.set(0, 0.02, 0.33);
    body.add(chestRing);
    const core = ball(0.045, red, 14);
    core.position.set(0, 0.02, 0.32);
    body.add(core);
    const coreGlow = glow(0.45);
    coreGlow.position.set(0, 0.02, 0.36);
    body.add(coreGlow);
    const backRing = new Mesh(new TorusGeometry(0.08, 0.014, 10, 32), ink);
    backRing.position.set(0, 0.12, -0.32);
    body.add(backRing);

    // neck
    const neck = rodY(0.16, 0.1, 0.12, plate);
    neck.position.y = 0.22;
    body.add(neck);

    // thruster: a red spike under the body, with a flame
    const nozzle = new Group();
    nozzle.position.set(0, -0.26, 0);
    face(nozzle, new Vector3(0, -1, -0.15));
    body.add(nozzle);
    nozzle.add(new Mesh(new ConeGeometry(0.06, 0.32, 12).rotateX(Math.PI / 2).translate(0, 0, 0.16), black));
    nozzle.add(new Mesh(new ConeGeometry(0.045, 0.24, 12).rotateX(Math.PI / 2).translate(0, 0, 0.2), red));
    const flame = new Mesh(new ConeGeometry(0.06, 0.4, 12, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), flameMat);
    nozzle.add(flame);
    const flameGlow = glow(0.5);
    flameGlow.position.z = 0.4;
    nozzle.add(flameGlow);

    // ---------- head ----------
    const head = new Group();
    head.position.y = 0.34;
    body.add(head);
    const HC = new Vector3(0, 0.42, 0);
    const R = 0.5;
    const helmet = ball(R, black, 48);
    helmet.position.copy(HC);
    head.add(helmet);
    // a red seam over the crown, ear to ear
    const crown = new Mesh(new TorusGeometry(R * 1.005, 0.006, 6, 80, Math.PI), ink);
    crown.position.copy(HC);
    crown.rotation.y = Math.PI / 2;
    head.add(crown);

    // LED face screen: a curved panel on the front of the helmet
    const screenGeo = new PlaneGeometry(0.78, 0.4, 24, 12);
    {
        const p = screenGeo.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const yaw = p.getX(i) / R, pit = p.getY(i) / R;
            const r = R + 0.006;
            p.setXYZ(i, Math.sin(yaw) * Math.cos(pit) * r, Math.sin(pit) * r, Math.cos(yaw) * Math.cos(pit) * r);
        }
        screenGeo.computeVertexNormals();
    }
    const screenAt = HC.clone().add(new Vector3(0, -0.02, 0));
    const screenBack = new Mesh(screenGeo, screenMat);
    screenBack.position.copy(screenAt);
    head.add(screenBack);
    const faceGeo = screenGeo.clone();
    faceGeo.scale(1.012, 1.012, 1.012);
    const faceMat = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
    const faceMesh = new Mesh(faceGeo, faceMat);
    faceMesh.position.copy(screenAt);
    head.add(faceMesh);
    // threshold 30: only the panel's outer border, not its inner facets
    const screenEdge = new LineSegments(new EdgesGeometry(screenGeo, 30), new LineBasicMaterial({ color: RED, transparent: true, opacity: 0.7, toneMapped: false }));
    screenEdge.position.copy(screenAt);
    head.add(screenEdge);

    // headphone pods with red rings
    for (const sx of [-1, 1]) {
        const pod = new Mesh(new CylinderGeometry(0.15, 0.15, 0.14, 28), plate);
        pod.rotation.z = Math.PI / 2;
        pod.position.set(sx * 0.5, 0.42, -0.02);
        head.add(pod);
        const ring = new Mesh(new TorusGeometry(0.1, 0.012, 8, 32), ink);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(sx * 0.575, 0.42, -0.02);
        head.add(ring);
        const g = glow(0.35);
        g.position.set(sx * 0.6, 0.42, -0.02);
        head.add(g);
    }

    // antennae: two angled rods with red spike tips, each on springs
    const antennae = [-1, 1].map((side) => {
        const base = new Group();
        base.position.set(side * 0.2, 0.84, 0.02);
        head.add(base);
        base.add(rodY(0.34, 0.026, 0.018, plate));
        const joint = new Group();
        joint.position.y = 0.34;
        base.add(joint);
        joint.add(new Mesh(new ConeGeometry(0.026, 0.26, 10).translate(0, 0.13, 0), red));
        const lg = glow(0.3);
        lg.position.y = 0.2;
        joint.add(lg);
        return { base, joint, lg, side, sx: spring(60, 5), sz: spring(55, 4.5), jx: spring(90, 5), jz: spring(80, 5) };
    });

    // ---------- legs: six, ending in red claw spikes ----------
    const LEG = [
        { z: 0.14, yaw: -0.55, phase: 0 },
        { z: -0.02, yaw: 0.05, phase: Math.PI },
        { z: -0.18, yaw: 0.6, phase: 0 },
    ];
    const legs = [];
    for (const side of [-1, 1]) {
        const mirror = new Group();
        mirror.scale.x = side;
        body.add(mirror);
        LEG.forEach((cfg, i) => {
            const hip = new Group();
            hip.position.set(0.2, -0.12, cfg.z);
            hip.rotation.y = cfg.yaw;
            mirror.add(hip);
            hip.add(ball(0.05, plate, 12));
            const lift = new Group();
            hip.add(lift);
            lift.add(rodX(0.36, 0.05, 0.04, black));
            const knee = new Group();
            knee.position.x = 0.36;
            lift.add(knee);
            knee.add(ball(0.055, plate, 12));
            knee.add(rodX(0.34, 0.038, 0.03, black));
            const claw = spike(0.3, 0.032, black);
            claw.position.x = 0.32;
            knee.add(claw);
            legs.push({
                side, i, hip, lift, knee, yaw0: cfg.yaw,
                phase: cfg.phase + (side > 0 ? Math.PI : 0) + rand(-0.3, 0.3),
                sw: spring(rand(55, 80), rand(6, 8)), li: spring(rand(55, 80), rand(6, 8)), kn: spring(rand(70, 100), rand(7, 9)),
                twitch: 0,
            });
        });
    }

    // ---------- wings: two pairs of long angular ornithopter blades ----------
    const ws = new Shape();
    [[0, 0.1], [0.45, 0.2], [1.05, 0.3], [1.95, 0.44], [1.84, 0.2], [1.45, 0.03], [0.95, -0.08], [0.45, -0.12], [0.12, -0.08]]
        .forEach(([x, y], i) => (i ? ws.lineTo(x, y) : ws.moveTo(x, y)));
    ws.closePath();
    const wingGeo = new ShapeGeometry(ws);
    wingGeo.rotateX(Math.PI / 2); // leading edge forward (+z)
    const wingEdgeGeo = new EdgesGeometry(wingGeo, 1);
    // panel lines: a segmented membrane, like the sheet
    const P = [
        [0.3, 0.14, 0.45, -0.12], [0.72, 0.24, 0.95, -0.08], [1.12, 0.31, 1.45, 0.03], [1.52, 0.37, 1.84, 0.2],
        [0.1, 0.02, 1.9, 0.38], [0.45, -0.12, 1.05, 0.3], [0.95, -0.08, 1.52, 0.37],
    ];
    const pp = [];
    P.forEach(([x1, y1, x2, y2]) => pp.push(x1, 0, y1, x2, 0, y2));
    const panelGeo = new BufferGeometry();
    panelGeo.setAttribute("position", new Float32BufferAttribute(pp, 3));
    const ghostMat = wingMat.clone();
    ghostMat.opacity = 0.18;
    const wings = [];
    for (const side of [-1, 1]) {
        const mirror = new Group();
        mirror.scale.x = side;
        body.add(mirror);
        [[0.16, 0.18, 0.02, -0.18, 1], [0.15, 0.08, -0.16, 0.28, 0.66]].forEach(([x, y, z, sweep0, size], j) => {
            const hinge = new Group();
            hinge.position.set(x, y, z);
            mirror.add(hinge);
            hinge.add(ball(0.05, plate, 12));
            const make = (ghost) => {
                const flap = new Group();
                hinge.add(flap);
                const sweep = new Group();
                flap.add(sweep);
                const twist = new Group();
                twist.scale.setScalar(size);
                sweep.add(twist);
                twist.add(new Mesh(wingGeo, ghost ? ghostMat : wingMat));
                if (!ghost) {
                    twist.add(new LineSegments(wingEdgeGeo, wingLine));
                    twist.add(new LineSegments(panelGeo, panelLine));
                    const spar = rodX(2.0, 0.035, 0.012, black);
                    spar.rotation.y = -Math.atan2(0.34, 1.95);
                    spar.position.z = 0.1;
                    twist.add(spar);
                }
                return { flap, sweep, twist };
            };
            const main = make(false);
            const ghost = make(true);
            wings.push({ side, j, ...main, ghost, sweep0, last: { flap: 0, sweep: sweep0, twist: 0 } });
        });
    }

    // seeker scan: a thin red fan from the face, swept across what it presents
    const fanGeo = new CircleGeometry(2.4, 24, -0.2, 0.4);
    fanGeo.rotateY(-Math.PI / 2);
    const scan = new Group();
    scan.position.set(0, 0.42, 0.5);
    const scanFill = new Mesh(fanGeo, new MeshBasicMaterial({ color: RED, transparent: true, opacity: 0.12, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }));
    const scanEdge = new LineSegments(new EdgesGeometry(fanGeo, 1), new LineBasicMaterial({ color: RED, transparent: true, opacity: 0.7 }));
    scan.add(scanFill, scanEdge);
    scan.visible = false;
    head.add(scan);
    let scanAmt = 0;

    // ---------- emotion effects: pixel art, like the LED face ----------
    const pixTex = (rows, color) => {
        const t = canvasTex(64, 64, (g, W) => {
            const n = rows.length, m = rows[0].length, c = Math.floor(W / Math.max(n, m));
            g.fillStyle = color;
            g.shadowColor = color;
            g.shadowBlur = 6;
            rows.forEach((row, y) => [...row].forEach((ch, x) => {
                if (ch === "#") g.fillRect(x * c + (W - m * c) / 2, y * c + (W - n * c) / 2, c - 1, c - 1);
            }));
        });
        t.magFilter = NearestFilter;
        return t;
    };
    const fxMat = (map) => new SpriteMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
    const TEX = {
        heart: pixTex([".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."], theme.red),
        spark: pixTex(["...#...", "...#...", "..###..", "#######", "..###..", "...#...", "...#..."], "#ffffff"),
        dot: pixTex(["##", "##"], "#ffffff"),
        anger: pixTex(["##.##", "#...#", ".....", "#...#", "##.##"], theme.red),
    };
    // floating particles (hearts, sparks) live in head space and rise
    const parts = Array.from({ length: 10 }, () => {
        const sp = new Sprite(fxMat(TEX.heart));
        sp.visible = false;
        head.add(sp);
        return { sp, age: 0, life: 1, vy: 0, vx: 0, size: 0.2 };
    });
    const emit = (kind, x, y, z, vx, vy, life, size) => {
        const p = parts.find((q) => !q.sp.visible);
        if (!p) return;
        p.sp.material.map = TEX[kind];
        p.sp.position.set(x, y, z);
        Object.assign(p, { age: 0, life, vx, vy, size });
        p.sp.visible = true;
    };
    let emitAt = 0;
    // thinking "..." and the anger mark stay put and pulse
    const dots = [0, 1, 2].map((i) => {
        const sp = new Sprite(fxMat(TEX.dot));
        sp.position.set(0.42 + i * 0.16, 1.12 + i * 0.07, 0.2);
        sp.scale.setScalar(0.09);
        sp.visible = false;
        head.add(sp);
        return sp;
    });
    const anger = new Sprite(fxMat(TEX.anger));
    anger.position.set(0.4, 0.98, 0.3);
    anger.visible = false;
    head.add(anger);

    // ---------- neon pass ----------
    // every armour part gets a red silhouette (an inflated back-face copy) and
    // faint red hard edges, like the glowing seams on the sheet
    const solids = [];
    root.traverse((o) => { if (o.isMesh && o.material.userData && o.material.userData.solid) solids.push(o); });
    // The silhouette is the mesh pushed out along its normals. A fixed
    // thickness goes below one pixel when Tok is small (in flight) and then
    // shimmers on and off as it moves, so the thickness is kept at about one
    // screen pixel whatever the size (see hullWidth below).
    const hulls = [];
    for (const m of solids) {
        const g = m.geometry.clone();
        hulls.push({ pos: g.attributes.position, base: m.geometry.attributes.position, nor: g.attributes.normal });
        m.add(new Mesh(g, neon));
        m.add(new LineSegments(new EdgesGeometry(m.geometry, 35), edgeMat));
    }
    let hullW = 0;
    function hullWidth(w) {
        if (hullW && Math.abs(w - hullW) / hullW < 0.12) return;
        hullW = w;
        for (const { pos, base, nor } of hulls) {
            for (let i = 0; i < pos.count; i++) {
                pos.setXYZ(i, base.getX(i) + nor.getX(i) * w, base.getY(i) + nor.getY(i) * w, base.getZ(i) + nor.getZ(i) * w);
            }
            pos.needsUpdate = true;
        }
    }
    // world units per screen pixel at the body: the camera sees about 6.2
    // units top to bottom at that distance
    const VIEW_H = 2 * camera.position.length() * Math.tan((camera.fov * Math.PI) / 360);

    // Fixed draw order for the see-through parts. Sorted by distance alone,
    // the wings and outlines swap order as Tok turns, and the lines blink.
    root.traverse((o) => {
        if (o.material === ghostMat) o.renderOrder = 1;
        else if (o.isLineSegments || o.material === neon) o.renderOrder = 2;
        else if (o.material === wingMat) o.renderOrder = 3;
        else if (o.isSprite || o.material === faceMat) o.renderOrder = 4;
    });
    // the membrane sits a hair behind its own outline, so it never dims it
    wingMat.polygonOffset = true;
    wingMat.polygonOffsetFactor = 1;
    wingMat.polygonOffsetUnits = 1;

    // hand-drawn feel: the lines "boil" a little while Tok sits still, redrawn
    // about seven times a second like frames of a hand-drawn animation. The
    // silhouette doesn't boil (it would thin out and flicker), and nothing
    // boils in flight.
    const sketch = [];
    root.traverse((o) => { if (o.isLineSegments) sketch.push(o); });
    let boilAt = 0, boiling = false;
    // smoothed wing beat: one running phase, so a change of speed never jumps
    const beat = { ph: 0, amp: 0.4, bias: 0.18, sweep: 0.07, twist: 0.35 };

    // ---------- state ----------
    const faces = {};
    const faceFor = (k) => (faces[k] ||= faceTex(k, theme.red));
    let mood = "neutral";
    let blinkAt = performance.now() + rand(2500, 5000);
    const head3 = { y: spring(40, 9), x: spring(40, 9) };
    const headRoll = spring(40, 7);
    faceMat.map = faceFor("neutral");

    function setMood(m) {
        mood = ALIAS[m] ?? m;
    }

    function kick(power) {
        for (const l of legs) { l.sw.v += rand(-1, 1) * power * 12; l.li.v += rand(-1, 1) * power * 12; l.kn.v += rand(-1, 1) * power * 10; }
        for (const a of antennae) { a.sx.v += rand(-1, 1) * power * 16; a.sz.v += rand(-1, 1) * power * 16; a.jx.v += rand(-1, 1) * power * 20; }
    }

    function resize(px, dpr) {
        renderer.setPixelRatio(dpr);
        renderer.setSize(px, px, false);
    }


    // f: { dt, t, yaw, pitch, roll, scale, flying, sleep, speed (0..1),
    //      ax, ay (accel, px/s^2), gazeX, gazeY (-1..1), pointing, grooming,
    //      curious, lit (0..1), landing, takeoff, mood,
    //      squash (-0.3..0.35, + is squashed), purr, stunt }
    function update(f) {
        const { dt, t } = f;
        setMood(f.mood);
        root.rotation.set(f.pitch, f.yaw, f.roll);
        // squash and stretch along its own up axis (stunts, landings);
        // the volume stays about the same
        const q = clamp(f.squash || 0, -0.3, 0.35);
        root.scale.set(f.scale * (1 + q * 0.5), f.scale * (1 - q), f.scale * (1 + q * 0.5));
        hullWidth(clamp((1.15 * VIEW_H) / (renderer.domElement.height * f.scale), 0.006, 0.03));

        // hover lights the neon up
        const lit = clamp(f.lit || 0, 0, 1);
        neon.color.copy(LINE).lerp(WHITE, lit * 0.8);
        edgeMat.color.copy(LINE).lerp(WHITE, lit * 0.8);
        wingLine.color.copy(LINE).lerp(WHITE, lit * 0.8);
        edgeMat.opacity = 0.5 + lit * 0.4;

        const air = !f.sleep;
        const ax = clamp(f.ax / 3000, -1.5, 1.5);
        const ay = clamp(f.ay / 3000, -1.5, 1.5);

        // head: tracks the cursor, lags the body, tilts when curious
        step(head3.y, air ? f.gazeX * 0.55 - ax * 0.15 : 0.15, dt);
        step(head3.x, air ? -f.gazeY * 0.3 + ay * 0.12 : 0.32, dt);
        const rollT = mood === "dizzy" ? Math.sin(t * 7) * 0.35 : mood === "confused" ? 0.3 : f.curious ? 0.25 : mood === "sad" ? -0.12 : 0;
        head.rotation.set(head3.x.x, head3.y.x, step(headRoll, rollT, dt));

        // face: pick the expression, blink, look toward the cursor
        const now = performance.now();
        let shown = mood;
        if ((mood === "neutral" || mood === "happy") && now > blinkAt) {
            if (now - blinkAt < 140) shown = "blink";
            else blinkAt = now + rand(2500, 6000);
        }
        faceMat.map = faceFor(shown);
        faceMat.map.offset.set(clamp(-f.gazeX * 0.04, -0.04, 0.04), clamp(f.gazeY * 0.03, -0.03, 0.03));
        faceMat.opacity = f.sleep ? 0.55 : 1;

        // core pulse
        core.scale.setScalar(1 + Math.sin(t * (f.sleep ? 1.5 : 4)) * 0.15);
        coreGlow.material.opacity = f.sleep ? 0.35 : 0.8;

        // antennae: springs pulled by acceleration; pinned back when angry,
        // up when surprised, drooping when sad or asleep
        for (const a of antennae) {
            const idle = air ? Math.sin(t * 1.7 + a.side) * 0.08 : 0;
            const pin = mood === "angry" ? -0.75 : mood === "surprised" || mood === "excited" ? 0.15 : mood === "sad" ? 0.55 : 0;
            const spread = mood === "surprised" ? -0.12 : -0.38;
            step(a.sx, -ay * 0.5 + (f.sleep ? 0.6 : 0) + idle + pin, dt);
            step(a.sz, a.side * spread - ax * 0.6 + idle * a.side, dt);
            step(a.jx, -ay * 0.6 + Math.sin(t * 2.3 + a.side * 2) * 0.1, dt);
            step(a.jz, a.side * -0.2 - ax * 0.7, dt);
            a.base.rotation.set(a.sx.x, 0, a.sz.x);
            a.joint.rotation.set(a.jx.x, 0, a.jz.x);
            // a soft pulse, not an on/off blink
            const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + a.side * 1.5);
            a.lg.material.opacity = f.sleep ? 0.15 : 0.35 + 0.55 * pulse * pulse;
        }

        // thruster: the belly spike burns in flight and idles while hovering
        const fly = f.flying || f.takeoff;
        const thrust = fly ? 0.7 + f.speed : air ? 0.22 : 0;
        flame.visible = flameGlow.visible = thrust > 0.01;
        // flickers like a flame, but smoothly (two waves, not a new random size every frame)
        flame.scale.set(1, 1, (0.78 + 0.22 * Math.sin(t * 31) * Math.sin(t * 17 + 1)) * thrust);
        flameGlow.material.opacity = Math.min(1, thrust);

        // legs: their own cycles and springs; front right points when
        // presenting, the front pair rubs together when grooming
        const freq = f.flying ? 8 + f.speed * 6 : 2.2;
        for (const l of legs) {
            if (air && Math.random() < dt * 0.25) l.twitch = rand(-0.5, 0.5);
            l.twitch *= 1 - Math.min(1, dt * 3);
            const c = Math.sin(t * freq + l.phase);
            const c2 = Math.sin(t * freq + l.phase + 1.4);
            let sw = 0, li = 0, kn = 0;
            if (f.sleep) {
                li = -0.1; kn = -2.2;
            } else if (f.pointing && l.i === 0 && l.side > 0) {
                sw = -0.35; li = 1.0; kn = -0.35;
            } else if (f.grooming && l.i === 0) {
                sw = -0.6 + Math.sin(t * 16 + l.side) * 0.18; li = 0.7; kn = -1.6 + Math.sin(t * 16) * 0.2;
            } else if (f.flying) {
                sw = c * 0.2 + ax * 0.25 * l.side - f.speed * 0.25 * (l.i - 1);
                li = 0.15 + c2 * 0.12 - ay * 0.3 - f.speed * 0.2;
                kn = -1.55 - f.speed * 0.35 + c2 * 0.15;
            } else {
                sw = c * 0.1 + l.twitch;
                li = 0.25 + c2 * 0.08 - ay * 0.25;
                kn = -1.45 + c * 0.12 + l.twitch * 0.4;
            }
            if (f.takeoff) { li -= 0.35; kn += 0.5; } // push off: legs straighten down
            if (f.landing) { li += 0.25; kn += 0.25; } // touchdown: legs spread to absorb it
            l.hip.rotation.y = l.yaw0 + step(l.sw, sw, dt);
            l.lift.rotation.z = step(l.li, li, dt);
            l.knee.rotation.z = step(l.kn, kn, dt);
        }

        // seeker scan while presenting
        scanAmt += ((f.pointing ? 1 : 0) - scanAmt) * Math.min(1, dt * 5);
        scan.visible = scanAmt > 0.02;
        if (scan.visible) {
            scan.rotation.y = Math.sin(t * 2.4) * 0.45;
            scanFill.material.opacity = 0.12 * scanAmt;
            scanEdge.material.opacity = 0.7 * scanAmt;
        }

        // wings: front and hind pairs alternate like a dragonfly. Hovering:
        // a visible stroke with feathering; flying: a fast blur; asleep:
        // folded back along the body; surprised: flared up.
        // The beat runs on one phase that only ever advances, and its size
        // eases between styles, so going from hover to flight (or any mood
        // change) never makes the wings jump.
        let rate, amp, bias, swAmp, twAmp;
        if (f.sleep) { rate = 0; amp = 0; bias = -0.05; swAmp = 0; twAmp = 0; }
        else if (f.takeoff) { rate = 40; amp = 0.8; bias = 0.3; swAmp = 0; twAmp = 0.5; } // big strokes to lift off
        else if (f.flying) { rate = 44; amp = 0.6; bias = 0.12; swAmp = 0.08; twAmp = 0.45; }
        else {
            rate = mood === "angry" || mood === "excited" ? 34 : f.purr ? 9 : 20;
            amp = f.purr ? 0.2 : 0.4; bias = 0.18; swAmp = 0.07; twAmp = 0.35;
            if (mood === "surprised") bias += 0.45;
            if (mood === "sad") bias -= 0.15;
        }
        beat.ph += rate * dt;
        const ease = Math.min(1, dt * 7);
        beat.amp += (amp - beat.amp) * ease;
        beat.bias += (bias - beat.bias) * ease;
        beat.sweep += (swAmp - beat.sweep) * ease;
        beat.twist += (twAmp - beat.twist) * ease;
        beat.fold = (beat.fold || 0) + ((f.sleep ? 1 : 0) - (beat.fold || 0)) * Math.min(1, dt * 4);
        for (const w of wings) {
            const ph = beat.ph + w.j * Math.PI;
            let flap = Math.sin(ph) * beat.amp + beat.bias;
            let sweep = w.sweep0 + Math.cos(ph) * beat.sweep;
            let twist = Math.cos(ph) * beat.twist;
            // asleep: folded back along the body
            sweep += (1.3 + w.j * 0.12 - sweep) * beat.fold;
            twist *= 1 - beat.fold;
            w.ghost.flap.rotation.z = w.last.flap;
            w.ghost.sweep.rotation.y = w.last.sweep;
            w.ghost.twist.rotation.x = w.last.twist;
            w.flap.rotation.z = flap;
            w.sweep.rotation.y = sweep;
            w.twist.rotation.x = twist;
            w.last = { flap, sweep, twist };
        }
        ghostMat.opacity = f.sleep ? 0 : f.flying ? 0.25 : 0.15;

        // emotion effects
        if (!f.sleep && now > emitAt) {
            if (mood === "in_love") {
                emit("heart", rand(-0.35, 0.35), 0.95, 0.25, rand(-0.08, 0.08), 0.45, 1.3, 0.17);
                emitAt = now + 420;
            } else if (mood === "excited") {
                const a = rand(0, Math.PI * 2);
                emit("spark", Math.cos(a) * 0.75, 0.45 + Math.sin(a) * 0.6, 0.3, Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.6, 0.13);
                emitAt = now + 160;
            }
        }
        for (const p of parts) {
            if (!p.sp.visible) continue;
            p.age += dt;
            if (p.age >= p.life) { p.sp.visible = false; continue; }
            const k = p.age / p.life;
            p.sp.position.x += p.vx * dt;
            p.sp.position.y += p.vy * dt;
            p.sp.scale.setScalar(p.size * (k < 0.2 ? k / 0.2 : 1));
            p.sp.material.opacity = 1 - k * k;
        }
        const cyc = (t * 2.2) % 4;
        dots.forEach((d, i) => { d.visible = mood === "thinking" && cyc > i; });
        anger.visible = mood === "angry";
        if (anger.visible) anger.scale.setScalar(0.2 * (1 + Math.sin(t * 12) * 0.15));

        // boil only while it sits still; in flight the lines stay put
        const still = !f.flying && !f.takeoff && !f.stunt;
        if (still && now > boilAt) {
            boilAt = now + 140;
            boiling = true;
            const j = 0.0045 / f.scale; // about a third of a pixel, whatever the size
            for (const o of sketch) o.position.set(rand(-j, j), rand(-j, j), rand(-j, j));
        } else if (!still && boiling) {
            boiling = false;
            for (const o of sketch) o.position.set(0, 0, 0);
        }

        renderer.render(scene, camera);
    }

    return { update, resize, kick, setMood };
}
