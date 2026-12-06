// 3D isometric GPU / CUDA / inference diagrams for the empty gutter boxes
// beside page sections. Each diagram is used at most once per page and only a
// few boxes get one; the rest stay empty on purpose. Wide desktop only
// (see .bp-zone in styles/blocks/home/frame.sass).

/* ---------- tiny isometric engine ---------- */
function iso(S = 9) {
    let out = "";
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const P = (x, y, z) => {
        const X = (x - y) * S * 0.866;
        const Y = (x + y) * S * 0.5 - z * S;
        minX = Math.min(minX, X); maxX = Math.max(maxX, X);
        minY = Math.min(minY, Y); maxY = Math.max(maxY, Y);
        return [X, Y];
    };
    const fmt = (list) => list.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
    const poly = (list, cls) => { out += `<polygon points="${fmt(list)}" class="${cls}"/>`; };
    const line = (a, b, cls = "g") => { out += `<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}" class="${cls}"/>`; };

    // solid box: front (y + d) face, right (x + w) face, top face
    const box = (x, y, z, w, d, h, top = "t") => {
        poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], "s");
        poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], "s2");
        poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], top);
    };
    // flat outline on the floor at height z
    const rect = (x, y, z, w, d, cls) => poly([P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)], cls);
    // grid lines on a top face
    const topGrid = (x, y, z, w, d, step) => {
        for (let i = step; i < w; i += step) line(P(x + i, y, z), P(x + i, y + d, z));
        for (let j = step; j < d; j += step) line(P(x, y + j, z), P(x + w, y + j, z));
    };
    const render = () => {
        const pad = 2;
        const vb = [minX - pad, minY - pad, maxX - minX + pad * 2, maxY - minY + pad * 2].map((n) => n.toFixed(1)).join(" ");
        return `<svg class="bp-iso" viewBox="${vb}" aria-hidden="true">${out}</svg>`;
    };
    return { P, poly, line, box, rect, topGrid, render };
}

const int = (min, max) => Math.round(min + Math.random() * (max - min));
const chance = (p) => Math.random() < p;
const shuffle = (list) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

/* ---------- diagrams ---------- */

// GPU die with an SM grid; busy SMs raised
const gpuDie = () => {
    const g = iso(8);
    g.box(0, 0, 0, 14, 9, 1);
    g.topGrid(0, 0, 1, 14, 9, 1.75);
    for (let i = 0; i < 8; i++)
        for (let j = 0; j < 5; j++)
            if (chance(0.16)) g.box(i * 1.75 + 0.25, j * 1.75 + 0.25, 1, 1.25, 1.25, int(1, 3) * 0.4, "r");
    return [g.render(), "gpu die · SM array"];
};

// die and four HBM stacks on an interposer
const dieHbm = () => {
    const g = iso(7);
    g.box(0, 0, 0, 22, 12, 0.6);
    const stacks = [[1, 1], [1, 7.5], [17.5, 1], [17.5, 7.5]];
    const back = stacks.filter(([, y]) => y < 5);
    const front = stacks.filter(([, y]) => y > 5);
    const stack = ([x, y]) => { for (let k = 0; k < 4; k++) g.box(x, y, 0.6 + k * 0.7, 3.5, 3.5, 0.55, k === 3 ? "f" : "t"); };
    back.forEach(stack);
    g.box(6.5, 2.5, 0.6, 9, 7, 1.4, "r");
    g.topGrid(6.5, 2.5, 2, 9, 7, 1.5);
    front.forEach(stack);
    return [g.render(), "die + hbm on interposer"];
};

// CUDA grid of blocks, one block exploded into threads
const cudaGrid = () => {
    const g = iso(8);
    const hot = [int(0, 2), int(0, 2)];
    for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) g.box(i * 3, j * 3, 0, 2.4, 2.4, 0.5, i === hot[0] && j === hot[1] ? "r" : "t");
    const cx = hot[0] * 3;
    const cy = hot[1] * 3;
    const z = 6.5;
    g.line(g.P(cx, cy, 0.5), g.P(cx - 0.6, cy - 0.6, z), "d");
    g.line(g.P(cx + 2.4, cy + 2.4, 0.5), g.P(cx + 3, cy + 3, z), "d");
    for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) g.box(cx - 0.6 + i * 0.9, cy - 0.6 + j * 0.9, z, 0.6, 0.6, 0.6, chance(0.25) ? "r" : "f");
    return [g.render(), "grid → block → threads"];
};

// tensor core: D = A x B + C as a gridded cube
const tensorCore = () => {
    const g = iso(10);
    const n = 4;
    g.box(0, 0, 0, n, n, n);
    for (let i = 1; i < n; i++) {
        g.line(g.P(i, 0, n), g.P(i, n, n));
        g.line(g.P(0, i, n), g.P(n, i, n));
        g.line(g.P(i, n, 0), g.P(i, n, n));
        g.line(g.P(0, n, i), g.P(n, n, i));
        g.line(g.P(n, i, 0), g.P(n, i, n));
        g.line(g.P(n, 0, i), g.P(n, n, i));
    }
    const k = int(0, n - 1);
    g.poly([g.P(k, n, n - 1), g.P(k + 1, n, n - 1), g.P(k + 1, n, n), g.P(k, n, n)], "r");
    return [g.render(), "tensor core · D = A×B + C"];
};

// paged kv cache pool: two sequences, free slots dashed
const kvPool = () => {
    const g = iso(8);
    g.box(0, 0, 0, 12, 6, 0.5);
    const cells = [];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) cells.push([i, j]);
    cells.forEach(([i, j]) => {
        const x = i * 2 + 0.3;
        const y = j * 2 + 0.3;
        const s = Math.random();
        if (s < 0.35) g.rect(x, y, 0.5, 1.4, 1.4, "d");
        else g.box(x, y, 0.5, 1.4, 1.4, s < 0.7 ? 1.2 : 0.7, s < 0.7 ? "f" : "r");
    });
    return [g.render(), "paged kv cache"];
};

// decoder layers stacked, residual stream through them
const layers = () => {
    const g = iso(8);
    const n = 5;
    for (let k = 0; k < n; k++) g.box(0, 0, k * 1.6, 9, 6, 0.45, k === n - 1 ? "f" : "t");
    const a = g.P(10.5, 3, 0);
    const b = g.P(10.5, 3, n * 1.6 + 0.6);
    g.line(a, b, "red");
    g.line(b, [b[0] - 3, b[1] + 5], "red");
    g.line(b, [b[0] + 3, b[1] + 5], "red");
    return [g.render(), "decoder layers × N"];
};

// memory hierarchy as a stepped tower
const memTower = () => {
    const g = iso(8);
    g.box(0, 0, 0, 11, 11, 1.2);
    g.box(2, 2, 1.2, 7, 7, 1.2);
    g.box(3.5, 3.5, 2.4, 4, 4, 1.2);
    g.box(4.75, 4.75, 3.6, 1.5, 1.5, 1.2, "r");
    return [g.render(), "hbm → l2 → smem → reg"];
};

// continuous batching: requests join and leave over time
const batching = () => {
    const g = iso(7);
    g.rect(0, 0, 0, 18, 8, "d");
    for (let lane = 0; lane < 5; lane++) {
        const start = int(0, 8);
        const len = int(4, 18 - start);
        g.box(start, lane * 1.6 + 0.3, 0, len, 1, 0.8, lane === 2 ? "r" : "t");
    }
    g.line(g.P(19, 0, 0), g.P(19, 8, 0), "red");
    return [g.render(), "continuous batching"];
};

const DIAGRAMS = [gpuDie, dieHbm, cudaGrid, tensorCore, kvPool, layers, memTower, batching];

/* ---------- placement ---------- */

function piece(make) {
    const [art, label] = make();
    const size = int(130, 210);
    const offset = int(24, 300 - size - 10);
    const top = int(8, 55);
    const opacity = (0.55 + Math.random() * 0.3).toFixed(2);
    const style = `--size:${size}px;--offset:${offset}px;--top:${top}%;--o:${opacity}`;
    return `<div class="bp-piece" style="${style}">${art}<span class="bp-piece__label">${label}</span></div>`;
}

const slot = (html, left = "", right = "") => /*html*/ `
    <div class="bp-slot">
        ${left ? `<div class="bp-zone bp-zone--left" aria-hidden="true">${left}</div>` : ""}
        ${right ? `<div class="bp-zone bp-zone--right" aria-hidden="true">${right}</div>` : ""}
        ${html}
    </div>
`;

// Wraps a page's sections. Only `count` sections get one diagram each, on a
// random side, never on neighbouring sections, and no diagram repeats.
export default function decorate(sections, count) {
    const want = count ?? Math.max(1, Math.round(sections.length * 0.45));
    const order = shuffle(sections.map((_, i) => i));
    const chosen = [];
    for (const i of order) {
        if (chosen.length >= want) break;
        if (chosen.some((c) => Math.abs(c - i) < 2)) continue;
        chosen.push(i);
    }
    const art = shuffle(DIAGRAMS);
    return sections.map((html, i) => {
        const k = chosen.indexOf(i);
        if (k === -1) return slot(html);
        const p = piece(art[k % art.length]);
        return chance(0.5) ? slot(html, p, "") : slot(html, "", p);
    });
}
