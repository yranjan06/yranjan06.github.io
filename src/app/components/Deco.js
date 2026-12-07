// 3D isometric GPU / CUDA / inference diagrams for the empty gutters beside
// page sections, drawn in the same style as the hero logo: dim walls, hatched
// tops, red edges on the parts that matter, and a bright copy revealed by a
// cursor spotlight (helpers/spotlight.js). Sizes follow the real gutter width
// (helpers/gutters.js). Each diagram is used at most once per page.

/* ---------- isometric engine ---------- */
let uid = 0;

function iso(S = 9) {
    const shapes = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    const P = (x, y, z) => {
        const X = (x - y) * S * 0.866;
        const Y = (x + y) * S * 0.5 - z * S;
        minX = Math.min(minX, X); maxX = Math.max(maxX, X);
        minY = Math.min(minY, Y); maxY = Math.max(maxY, Y);
        return [X, Y];
    };

    // kinds: wall, flat (plain top), top (hatched), hot (hatched, red edge), dash
    const poly = (pts, kind) => shapes.push({ t: "poly", pts, kind });
    // kinds: grid, red, dashline, pin, leader
    const line = (a, b, kind = "grid") => shapes.push({ t: "line", a, b, kind });
    // labels are sized relative to the drawing so they read at ~10px when shown
    const FS = S * 2.1;
    const text = (p, str) => {
        shapes.push({ t: "text", p, str });
        maxX = Math.max(maxX, p[0] + str.length * FS * 0.62);
        minX = Math.min(minX, p[0]);
        minY = Math.min(minY, p[1] - FS);
    };

    const box = (x, y, z, w, d, h, top = "top") => {
        poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], "wall");
        poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], "wall");
        poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], top);
    };
    const rect = (x, y, z, w, d, kind = "dash") => poly([P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)], kind);
    const topGrid = (x, y, z, w, d, step) => {
        for (let i = step; i < w - 0.01; i += step) line(P(x + i, y, z), P(x + i, y + d, z));
        for (let j = step; j < d - 0.01; j += step) line(P(x, y + j, z), P(x + w, y + j, z));
    };

    const render = (aria = "") => {
        const id = ++uid;
        const pad = S * 0.8;
        const x0 = minX - pad, y0 = minY - pad;
        const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2;
        const r = Math.max(w, h) * 0.42;
        const f = (n) => n.toFixed(1);
        const pts = (list) => list.map((p) => `${f(p[0])},${f(p[1])}`).join(" ");
        const draw = (lit) => shapes.map((s) => {
            if (s.t === "text") return lit ? "" : `<text x="${f(s.p[0])}" y="${f(s.p[1])}" font-size="${f(FS)}" class="dz__text">${s.str}</text>`;
            if (s.t === "line") return `<line x1="${f(s.a[0])}" y1="${f(s.a[1])}" x2="${f(s.b[0])}" y2="${f(s.b[1])}" class="dz__${s.kind}"/>`;
            const hatch = s.kind === "top" || s.kind === "hot" ? ` fill="url(#dz-h${lit ? "l" : ""}-${id})"` : "";
            return `<polygon points="${pts(s.pts)}" class="dz__${s.kind}"${hatch}/>`;
        }).join("");
        const hs = Math.max(4, S * 0.65);
        return /*html*/ `
            <svg class="dz" viewBox="${f(x0)} ${f(y0)} ${f(w)} ${f(h)}" data-spot ${aria ? `role="img" aria-label="${aria}"` : `aria-hidden="true"`}>
                <defs>
                    <pattern id="dz-h-${id}" width="${hs}" height="${hs}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <rect width="${hs}" height="${hs}" class="dz__hatch-bg"/><line x1="0" y1="0" x2="0" y2="${hs}" class="dz__hatch"/>
                    </pattern>
                    <pattern id="dz-hl-${id}" width="${hs}" height="${hs}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <rect width="${hs}" height="${hs}" class="dz__hatch-bg"/><line x1="0" y1="0" x2="0" y2="${hs}" class="dz__hatch dz__hatch--lit"/>
                    </pattern>
                    <radialGradient id="dz-g-${id}" class="spot-grad" gradientUnits="userSpaceOnUse" cx="-9999" cy="-9999" r="${f(r)}">
                        <stop offset="0" stop-color="#fff"/>
                        <stop offset=".45" stop-color="#fff" stop-opacity=".55"/>
                        <stop offset="1" stop-color="#fff" stop-opacity="0"/>
                    </radialGradient>
                    <mask id="dz-m-${id}" maskUnits="userSpaceOnUse" x="${f(x0 - w)}" y="${f(y0 - h)}" width="${f(w * 3)}" height="${f(h * 3)}">
                        <rect x="${f(x0 - w)}" y="${f(y0 - h)}" width="${f(w * 3)}" height="${f(h * 3)}" fill="url(#dz-g-${id})"/>
                    </mask>
                </defs>
                <g class="dz__base">${draw(false)}</g>
                <g class="dz__lit spot-lit" mask="url(#dz-m-${id})">${draw(true)}</g>
            </svg>
        `;
    };

    return { P, poly, line, text, box, rect, topGrid, render };
}

const int = (min, max) => Math.round(min + Math.random() * (max - min));
const rand = (min, max) => min + Math.random() * (max - min);
const chance = (p) => Math.random() < p;
const shuffle = (list) => {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
};

/* ---------- GPU board (hero gutter) ---------- */
export function gpuBoard() {
    const g = iso(7);
    g.box(0, 0, 0, 40, 24, 1.2, "flat");
    for (let i = 0; i < 12; i++) g.line(g.P(8 + i * 1.4, 24, 0.15), g.P(8 + i * 1.4, 24, 1.05), "pin");
    [[4, 3], [30, 3], [4, 16], [30, 16]]
        .concat([[14, 7]])
        .sort((a, b) => a[0] + a[1] - (b[0] + b[1]))
        .forEach(([x, y]) => {
            if (x === 14) { g.box(14, 7, 1.2, 12, 10, 2, "hot"); g.topGrid(14, 7, 3.2, 12, 10, 2); }
            else g.box(x, y, 1.2, 6, 5, 1, "top");
        });
    const die = g.P(26, 7, 3.2);
    g.line(die, [die[0] + 34, die[1] - 26], "leader");
    g.line([die[0] + 34, die[1] - 26], [die[0] + 52, die[1] - 26], "leader");
    g.text([die[0] + 56, die[1] - 21], "T4 · 40 SMs");
    const mem = g.P(36, 16, 2.2);
    g.line(mem, [mem[0] + 26, mem[1] + 8], "leader");
    g.text([mem[0] + 30, mem[1] + 14], "vram");
    const pcie = g.P(14, 24, 0.6);
    g.line(pcie, [pcie[0] - 22, pcie[1] + 20], "leader");
    g.text([pcie[0] - 22 - 8 * 2.1 * 7 * 0.62, pcie[1] + 36], "pcie x16");
    return g.render("Isometric drawing of a GPU board with die, memory chips and PCIe connector");
}

/* ---------- gutter diagrams ---------- */

// GPU die with an SM grid; busy SMs raised
const gpuDie = () => {
    const g = iso(8);
    g.box(0, 0, 0, 14, 9, 1, "flat");
    g.topGrid(0, 0, 1, 14, 9, 1.75);
    for (let i = 0; i < 8; i++)
        for (let j = 0; j < 5; j++)
            if (chance(0.16)) g.box(i * 1.75 + 0.25, j * 1.75 + 0.25, 1, 1.25, 1.25, int(1, 3) * 0.4, chance(0.5) ? "hot" : "top");
    return [g.render(), "gpu die · SM array"];
};

// die and four HBM stacks on an interposer
const dieHbm = () => {
    const g = iso(7);
    g.box(0, 0, 0, 22, 12, 0.6, "flat");
    const stack = ([x, y]) => { for (let k = 0; k < 4; k++) g.box(x, y, 0.6 + k * 0.7, 3.5, 3.5, 0.55, k === 3 ? "top" : "flat"); };
    [[1, 1], [17.5, 1]].forEach(stack);
    g.box(6.5, 2.5, 0.6, 9, 7, 1.4, "hot");
    g.topGrid(6.5, 2.5, 2, 9, 7, 1.5);
    [[1, 7.5], [17.5, 7.5]].forEach(stack);
    return [g.render(), "die + hbm on interposer"];
};

// CUDA grid of blocks, one block exploded into threads
const cudaGrid = () => {
    const g = iso(8);
    const hot = [int(0, 2), int(0, 2)];
    for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) g.box(i * 3, j * 3, 0, 2.4, 2.4, 0.5, i === hot[0] && j === hot[1] ? "hot" : "top");
    const cx = hot[0] * 3;
    const cy = hot[1] * 3;
    const z = 6.5;
    g.line(g.P(cx, cy, 0.5), g.P(cx - 0.6, cy - 0.6, z), "dashline");
    g.line(g.P(cx + 2.4, cy + 2.4, 0.5), g.P(cx + 3, cy + 3, z), "dashline");
    for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) g.box(cx - 0.6 + i * 0.9, cy - 0.6 + j * 0.9, z, 0.6, 0.6, 0.6, chance(0.25) ? "hot" : "top");
    return [g.render(), "grid → block → threads"];
};

// tensor core: D = A x B + C as a gridded cube
const tensorCore = () => {
    const g = iso(10);
    const n = 4;
    g.box(0, 0, 0, n, n, n, "top");
    for (let i = 1; i < n; i++) {
        g.line(g.P(i, n, 0), g.P(i, n, n));
        g.line(g.P(0, n, i), g.P(n, n, i));
        g.line(g.P(n, i, 0), g.P(n, i, n));
        g.line(g.P(n, 0, i), g.P(n, n, i));
    }
    const k = int(0, n - 1);
    g.poly([g.P(k, n, n - 1), g.P(k + 1, n, n - 1), g.P(k + 1, n, n), g.P(k, n, n)], "hot");
    return [g.render(), "tensor core · D = A×B + C"];
};

// paged kv cache pool: two sequences, free slots dashed
const kvPool = () => {
    const g = iso(8);
    g.box(0, 0, 0, 12, 6, 0.5, "flat");
    for (let j = 0; j < 3; j++)
        for (let i = 0; i < 6; i++) {
            const x = i * 2 + 0.3;
            const y = j * 2 + 0.3;
            const s = Math.random();
            if (s < 0.35) g.rect(x, y, 0.5, 1.4, 1.4, "dash");
            else g.box(x, y, 0.5, 1.4, 1.4, s < 0.7 ? 1.2 : 0.7, s < 0.7 ? "top" : "hot");
        }
    return [g.render(), "paged kv cache"];
};

// decoder layers stacked, residual stream through them
const layers = () => {
    const g = iso(8);
    const n = 5;
    for (let k = 0; k < n; k++) g.box(0, 0, k * 1.6, 9, 6, 0.45, k === n - 1 ? "hot" : "top");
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
    g.box(0, 0, 0, 11, 11, 1.2, "top");
    g.box(2, 2, 1.2, 7, 7, 1.2, "top");
    g.box(3.5, 3.5, 2.4, 4, 4, 1.2, "top");
    g.box(4.75, 4.75, 3.6, 1.5, 1.5, 1.2, "hot");
    return [g.render(), "hbm → l2 → smem → reg"];
};

// continuous batching: requests join and leave over time
const batching = () => {
    const g = iso(7);
    g.rect(0, 0, 0, 18, 8, "dash");
    for (let lane = 0; lane < 5; lane++) {
        const start = int(0, 8);
        const len = int(4, 18 - start);
        g.box(start, lane * 1.6 + 0.3, 0, len, 1, 0.8, lane === 2 ? "hot" : "top");
    }
    g.line(g.P(19, 0, 0), g.P(19, 8, 0), "red");
    return [g.render(), "continuous batching"];
};

export const DIAGRAMS = [gpuDie, dieHbm, cudaGrid, tensorCore, kvPool, layers, memTower, batching];

/* ---------- placement ---------- */

function piece(make) {
    const [art, label] = make();
    // sized by CSS to fill its gutter box (see .bp-zone / .bp-piece in frame.sass)
    return `<div class="bp-piece"><div class="bp-piece__art">${art}</div><span class="bp-piece__label">${label}</span></div>`;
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
