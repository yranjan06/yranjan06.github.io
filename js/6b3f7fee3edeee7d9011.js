"use strict";
(self["webpackChunkportfolio"] = self["webpackChunkportfolio"] || []).push([[942],{

/***/ 942
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

// ESM COMPAT FLAG
__webpack_require__.r(__webpack_exports__);

// EXPORTS
__webpack_require__.d(__webpack_exports__, {
  "default": () => (/* binding */ Home)
});

// EXTERNAL MODULE: ./src/app/consts/media.js + 2 modules
var media = __webpack_require__(289);
;// ./src/app/blocks/home/Hero.js


/* ---------- isometric logo ---------- */
// The site logo (images/logo.svg) is two flat shapes on a 52 x 52 grid.
// We extrude both and draw them in isometric view.
const LOGO_SHAPES = [
    [[1, 1], [51, 1], [51, 25], [38, 25], [38, 12], [13, 12], [13, 51], [1, 51]],
    [[21, 25], [34, 25], [34, 38], [51, 38], [51, 51], [21, 51]],
];
const UNIT = 5;          // px per logo unit
const HEIGHT = 8;        // extrusion height, in logo units
const OX = 520;          // projection origin
const OY = 52;

const iso = (x, y, z) => [
    OX + (x - y) * UNIT * 0.866,
    OY + (x + y) * UNIT * 0.5 - z * UNIT,
];
const pts = (list) => list.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");

const inside = ([px, py], poly) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
};

function extrude(poly, index) {
    const walls = [];
    poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length];
        const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const len = Math.hypot(dx, dy);
        let n = [dy / len, -dx / len];
        if (inside([mid[0] + n[0] * 0.5, mid[1] + n[1] * 0.5], poly)) n = [-n[0], -n[1]];
        // only walls facing the viewer (+x or +y) are visible
        if (n[0] + n[1] <= 0) return;
        walls.push({ depth: mid[0] + mid[1], a, b });
    });
    walls.sort((p, q) => p.depth - q.depth);

    const wallSvg = walls
        .map(({ a, b }) => `<polygon class="iso__wall" points="${pts([
            iso(a[0], a[1], 0), iso(b[0], b[1], 0), iso(b[0], b[1], HEIGHT), iso(a[0], a[1], HEIGHT),
        ])}"/>`)
        .join("");
    const top = `<polygon class="iso__top" points="${pts(poly.map(([x, y]) => iso(x, y, HEIGHT)))}"/>`;

    return `<g class="iso__slab" style="--i:${index}">${wallSvg}${top}</g>`;
}

function logoSvg() {
    const slabs = LOGO_SHAPES.map(extrude).join("");

    // 30 degree angle mark at the far corner of the top face
    const corner = iso(51, 1, HEIGHT);
    const arm = 46;
    const flat = [corner[0] + arm, corner[1]];
    const slope = [corner[0] + arm * 0.866, corner[1] + arm * 0.5];

    return /*html*/ `
        <svg class="bp-hero__iso" viewBox="0 0 880 330" role="img" aria-label="The site logo drawn in 3D, isometric view">
            <defs>
                <pattern id="bp-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="7" class="iso__hatch"/>
                </pattern>
            </defs>
            <line class="bp-guide" x1="0" y1="0" x2="880" y2="330"/>
            <line class="bp-guide" x1="880" y1="0" x2="0" y2="330"/>
            <g class="iso">${slabs}</g>
            <g class="bp-angle">
                <line x1="${corner[0]}" y1="${corner[1]}" x2="${flat[0] + 14}" y2="${flat[1]}"/>
                <path d="M ${flat[0]} ${flat[1]} A ${arm} ${arm} 0 0 1 ${slope[0].toFixed(1)} ${slope[1].toFixed(1)}"/>
                <text x="${flat[0] + 8}" y="${corner[1] + 22}">30°</text>
            </g>
        </svg>
    `;
}

/* ---------- isometric GPU (desktop gutter) ---------- */
// A bare GPU board in the same style as the logo: board, die, memory chips,
// and PCIe fingers on the front edge. Units are arbitrary grid steps.
function gpuSvg() {
    const U = 3.6;
    const ox = 100;
    const oy = 46;
    const P = (x, y, z) => [ox + (x - y) * U * 0.866, oy + (x + y) * U * 0.5 - z * U];
    const box = (x, y, z, w, d, h, cls) => {
        const top = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)];
        const right = [P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)];
        const front = [P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)];
        return `<g class="gpu__part ${cls}">
            <polygon class="iso__wall" points="${pts(front)}"/>
            <polygon class="iso__wall" points="${pts(right)}"/>
            <polygon class="gpu__top" points="${pts(top)}"/>
        </g>`;
    };

    const board = box(0, 0, 0, 40, 24, 1.2, "gpu__board");
    const parts = [
        { x: 4, y: 3, w: 6, d: 5, h: 1, cls: "gpu__mem" },
        { x: 30, y: 3, w: 6, d: 5, h: 1, cls: "gpu__mem" },
        { x: 14, y: 7, w: 12, d: 10, h: 2, cls: "gpu__die" },
        { x: 4, y: 16, w: 6, d: 5, h: 1, cls: "gpu__mem" },
        { x: 30, y: 16, w: 6, d: 5, h: 1, cls: "gpu__mem" },
    ]
        .sort((a, b) => a.x + a.y - (b.x + b.y))
        .map((p) => box(p.x, p.y, 1.2, p.w, p.d, p.h, p.cls))
        .join("");

    // PCIe fingers on the front face of the board
    const fingers = Array.from({ length: 12 }, (_, i) => {
        const x = 8 + i * 1.4;
        const a = P(x, 24, 0.15);
        const b = P(x, 24, 1.05);
        return `<line class="gpu__pin" x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/>`;
    }).join("");

    // leader lines to labels
    const die = P(26, 7, 3.2);
    const mem = P(36, 16, 2.2);
    const pcie = P(14, 24, 0.6);

    return /*html*/ `
        <svg class="bp-hero__gpu-svg" viewBox="0 0 270 200" role="img" aria-label="Isometric drawing of a GPU board with die, memory chips and PCIe connector">
            ${board}
            ${fingers}
            ${parts}
            <g class="gpu__labels">
                <path d="M ${die[0].toFixed(1)} ${die[1].toFixed(1)} L ${(die[0] + 30).toFixed(1)} ${(die[1] - 22).toFixed(1)} L ${(die[0] + 72).toFixed(1)} ${(die[1] - 22).toFixed(1)}"/>
                <circle cx="${die[0].toFixed(1)}" cy="${die[1].toFixed(1)}" r="2"/>
                <text x="${(die[0] + 32).toFixed(1)}" y="${(die[1] - 27).toFixed(1)}">T4 · 40 SMs</text>
                <path d="M ${mem[0].toFixed(1)} ${mem[1].toFixed(1)} L ${(mem[0] + 26).toFixed(1)} ${(mem[1] + 6).toFixed(1)}"/>
                <text x="${(mem[0] + 30).toFixed(1)}" y="${(mem[1] + 10).toFixed(1)}">vram</text>
                <path d="M ${pcie[0].toFixed(1)} ${pcie[1].toFixed(1)} L ${(pcie[0] - 18).toFixed(1)} ${(pcie[1] + 18).toFixed(1)}"/>
                <text x="${(pcie[0] - 52).toFixed(1)}" y="${(pcie[1] + 30).toFixed(1)}">pcie x16</text>
            </g>
        </svg>
    `;
}

/* ---------- small outline icons ---------- */
const icon = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICONS = {
    code: icon(`<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 4l-4 16"/>`),
    pin: icon(`<path d="M12 21s-7-6.1-7-11a7 7 0 0 1 14 0c0 4.9-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>`),
    mail: icon(`<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>`),
    clock: icon(`<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>`),
    spark: icon(`<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>`),
};

const row = (iconName, content) => /*html*/ `
    <div class="bp-hero__row">
        <span class="bp-hero__icon">${ICONS[iconName]}</span>
        <span class="bp-hero__value">${content}</span>
    </div>
`;

/* harmony default export */ const Hero = ((t) => {
    const taglines = t.description.split("·").map((s) => s.trim()).filter(Boolean);
    const email = media/* default */.A.emailRaw;

    return /*html*/ `
        <section class="bp-hero" aria-label="Intro">
            <div class="bp-hero__dim" aria-hidden="true"><span data-dim-width>768</span></div>

            <figure class="bp-hero__gpu" aria-hidden="true">
                <figcaption class="bp-note bp-note--gpu">fig 0. a gpu, unboxed</figcaption>
                ${gpuSvg()}
            </figure>

            <div class="bp-hero__stage">
                ${logoSvg()}
                <p class="bp-note bp-note--stage" aria-hidden="true">
                    <svg viewBox="0 0 40 40" class="bp-note__arrow"><path d="M30 34 C 14 30, 8 20, 10 6 M10 6 l-5 7 M10 6 l6 6"/></svg>
                    my logo, extruded.<br>hover it
                </p>
            </div>

            <div class="bp-hero__id">
                <div class="bp-hero__avatar">
                    <span class="bp-hero__diameter" aria-hidden="true"><span>ø160</span></span>
                    <img src="/images/hero.webp" alt="Illustration of Ranjan" width="160" height="160">
                </div>
                <div class="bp-hero__name">
                    <h1>Ranjan Yadav</h1>
                    <p class="bp-hero__tagline" data-taglines='${JSON.stringify(taglines).replace(/'/g, "&#39;")}'>${taglines[0] ?? ""}</p>
                </div>
            </div>

            <div class="bp-hero__band" aria-hidden="true"><span>32</span></div>

            <div class="bp-hero__info">
                <div class="bp-hero__col">
                    ${row("code", "LLM inference + AI systems")}
                    ${row("pin", "India")}
                    ${row("mail", `<a href="mailto:${email}">${email}</a>`)}
                </div>
                <div class="bp-hero__col">
                    ${row("clock", `<span data-clock>IST</span>`)}
                    ${row("spark", t.status)}
                </div>
            </div>

            <div class="bp-hero__social">
                <p class="bp-note bp-note--follow" aria-hidden="true">
                    follow me
                    <svg viewBox="0 0 40 40" class="bp-note__arrow"><path d="M8 4 C 6 18, 14 28, 32 30 M32 30 l-7 -5 M32 30 l-6 5"/></svg>
                </p>
                <a class="bp-hero__icon bp-hero__icon--link" href="${media/* default */.A.X}" aria-label="X"><img src="/images/icons/X.svg" alt=""></a>
                <a class="bp-hero__icon bp-hero__icon--link" href="${media/* default */.A.github}" aria-label="GitHub"><img src="/images/icons/github.svg" alt=""></a>
                <a class="bp-hero__icon bp-hero__icon--link" href="${media/* default */.A.discord}" aria-label="Discord"><img src="/images/icons/discord.svg" alt=""></a>
                <a class="bp-hero__icon bp-hero__icon--link" href="mailto:${email}" aria-label="Email"><img src="/images/icons/email.svg" alt=""></a>
            </div>
        </section>
    `;
});

// EXTERNAL MODULE: ./src/app/consts/blogPosts.js + 6 modules
var blogPosts = __webpack_require__(775);
;// ./src/app/blocks/home/Notes.js


const featuredNotes = blogPosts/* blogPosts */.A5
    .filter((post) => !post.locked && post.slug.startsWith("azure-data-engineers-part-"))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 4);

function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

/* harmony default export */ const Notes = (() => {
    if (!featuredNotes.length) return "";

    return /*html*/ `
        <section class="bp-sec bp-blog" id="blogs">
            <div class="bp-sec__head">
                <h2 class="h2">blogs</h2>
                <span class="bp-sec__meta">(${featuredNotes.length})</span>
                <a class="bp-sec__link" href="/blog">View all ~~></a>
            </div>
            <div class="bp-posts">
                ${featuredNotes
                    .map(
                        (post, i) => /*html*/ `
                            <article class="bp-post">
                                <div class="bp-post__side">
                                    <span class="bp-post__index">${String(i + 1).padStart(2, "0")}</span>
                                    <span class="bp-post__date">${formatDate(post.date)}</span>
                                    <span class="bp-post__time">${post.readTime} min read</span>
                                </div>
                                <div class="bp-post__main">
                                    <h3 class="bp-post__title"><a href="/blog#${post.slug}">${post.title}</a></h3>
                                    <p class="bp-post__excerpt">${post.excerpt}</p>
                                    <div class="bp-post__foot">
                                        <div class="bp-badges">${post.categories.map((c) => `<span class="bp-badge">${c}</span>`).join("")}</div>
                                        <a class="bp-post__read" href="/blog#${post.slug}">read -></a>
                                    </div>
                                </div>
                            </article>
                        `
                    )
                    .join("")}
            </div>
        </section>
    `;
});

;// ./src/app/blocks/home/About.js
/* harmony default export */ const About = ((t) => {
    return /*html*/ `
        <section class="about">
            <div class="about__content">
                <h2 class="h2">${t.title}</h2>
                <div class="about__text">
                    ${t.description.map(
                        (text) =>
                            /*html*/ `<p class="about__description">${text}</p>`
                    ).join("")}
                </div>

                <a href="/about-me" class="button">${t.button} -></a>
            </div>
            <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3C/svg%3E" data-src="/images/about-me-original.webp" alt="About Ranjan" class="lazy-loading about__image" loading="lazy">
        </section>
    `;
});

;// ./src/app/blocks/home/Contacts.js


const contacts = [
    {
        name: "discord",
        text: media/* default */.A.discordTag,
    },
    {
        name: "email",
        text: media/* default */.A.emailRaw,
    }
];

/* harmony default export */ const Contacts = ((t) => {
    return /*html*/ `
        <sections class="contacts" id="contacts">
            <h2 class="h2">${t.title}</h2>
            <div class="contacts__content">
                <p class="contacts__description">${t.text}</p>
                <div class="contacts__media">
                    <h3 class="contacts__title">${t.media}</h3>
                    <div class="contacts__list">
                        ${contacts
                            .map(
                                (contact) => /*html*/ `
                            <a class="contact" href="${media/* default */.A[contact.name]}">
                                <img src="/images/icons/${
                                    contact.name
                                }.svg" alt="">
                                <div class="contact__name">${contact.text}</div>
                            </a>
                        `
                            )
                            .join("")}
                    </div>
                </div>
            </div>

        </sections>
    `;
});

// EXTERNAL MODULE: ./src/app/blocks/home/Sections.js + 2 modules
var Sections = __webpack_require__(982);
// EXTERNAL MODULE: ./src/app/components/Deco.js
var Deco = __webpack_require__(44);
;// ./src/app/views/Home.js









// Hatched divider between sections, numbered like a drawing sheet.
const Band = (n) => /*html*/ `
    <div class="bp-band" aria-hidden="true"><span>${String(n).padStart(2, "0")}</span></div>
`;

/* harmony default export */ const Home = ((t, locale) => {
    const sections = [
        (0,Sections/* Now */.jQ)(),
        (0,Sections/* Inference */.g5)(),
        (0,Sections/* Work */.Qj)(),
        (0,Sections/* Hackathons */.bG)(),
        (0,Sections/* Teaching */.sK)(),
        (0,Sections/* Experience */.Je)(),
        Notes(),
        (0,Sections/* Skills */.zM)(t.skills),
        About(t.about),
        Contacts(t.contacts),
    ];

    return /*html*/`
        ${Hero(t.hero)}
        ${(0,Deco/* default */.A)(sections, 4).map((html, i) => `${Band(i + 1)}${html}`).join("")}
    `;
});


/***/ }

}]);