// Tok: a small robotic bug that lives on the site and acts as its guide.
// It perches in the empty side space, flies to sections on request, points
// at them and explains them, comments the first time you reach a section,
// and reacts when you poke it.
//
// The body is real 3D (helpers/tok3d.js, three.js, loaded after the page is
// idle). This file moves it around the screen and drives its 3D pose with
// springs: yaw toward where it's heading, lean into speed, bank into turns,
// and depth: it backs off while travelling, swoops close when it arrives
// somewhere or you hover it, and gets knocked back when poked.
// On small or touch screens it stays docked in the corner; with reduced
// motion it stays docked and calm. "go sleep" parks it and is remembered.
const CANVAS_BIG = 340; // canvas size in CSS px on desktop (room for the wingspan)
const CANVAS_DOCK = 240; // docked on wide screens without gutters
const CANVAS_SMALL = 170; // docked on phones
const TYPE_MS = 16; // typewriter speed per character

let tok = null; // the single instance
let loading = false;

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[(Math.random() * list.length) | 0];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// damped spring for one number
const spring = (k, c, x = 0) => ({ x, v: 0, k, c });
function step(sp, target, dt) {
    sp.v += (sp.k * (target - sp.x) - sp.c * sp.v) * dt;
    sp.x += sp.v * dt;
    return sp.x;
}
const store = {
    get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } },
    sget: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } },
    sset: (k, v) => { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch { /* private mode */ } },
};

// ---------- what Tok says ----------
const SECTIONS = {
    now: "this is what he's working on right now.",
    inference: "the core stuff. he builds LLM serving engines from scratch, on a free Kaggle T4.",
    work: "AI projects that actually shipped. the links are real, go poke those instead of me.",
    hackathons: "hackathon builds. fast, scrappy, fun.",
    teaching: "he teaches this too. vLLM internals, sometimes in Hinglish.",
    experience: "where he does it for real, as the tech lead at a nonprofit.",
    blogs: "his writing. long reads about GPUs and serving.",
    skills: "the toolbox. yes, all of it.",
    contacts: "this is where you say hi. it goes straight to his inbox.",
};

// what Tok says, by reaction. line() never repeats the same one twice in a row.
const LINES = {
    flinch: ["hey!", "ow.", "rude.", "ow. that was my KV cache.", "careful, I'm load-bearing.", "no touching the hardware, sir.", "excuse me. precision instrument here."],
    dodge: ["missed me.", "too slow.", "nope.", "latency too high, try again.", "you'll have to batch better than that."],
    giggle: ["hehe. stop.", "that tickles my sensors.", "ok ok, I'm awake.", "hehe. my fans are spinning."],
    spin: ["wheee.", "do that again. actually, don't.", "I can see my own wings."],
    sulk: ["I'm not talking to you.", "talk to the wing.", "hmph.", "we're done here."],
    fakeSleep: ["zzz. I'm asleep. go away.", "this unit is in low power mode.", "zzz. leave a message after the beep."],
    fakeSleepWoken: ["HEY. I was meditating.", "rude. I was defragmenting.", "I was NOT asleep."],
    boop: ["boop.", "poke back.", "how do YOU like it?", "see? not fun."],
    dizzy: ["ok that's it. I need a moment on the other side.", "everything is spinning. bye."],
    hr: ["that's it. I'm reporting this to HR. I am HR.", "one more and I file a bug report. and I AM the bug."],
    ignore: ["...", "still not talking.", "the wing has nothing to say.", "I can't hear you, I'm a robot."],
    shake: ["whoa, careful with that cursor.", "is your cursor ok?", "easy there.", "are you trying to swat me?"],
    scroll: ["slow down, I get motion sick.", "speedrunning the portfolio?", "whoa, the projects aren't going anywhere."],
    copy: ["copying his stuff? he'd be flattered.", "ctrl+c spotted.", "taking notes? good."],
    back: ["oh, you're back.", "missed you. a normal amount.", "welcome back. I kept your spot warm."],
    nap: ["huh? I wasn't sleeping.", "I was just resting my LEDs.", "I'm up. totally up."],
    dblclick: ["wheee!", "again! no, wait.", "barrel roll unlocked."],
    context: ["no right-clicking the robot.", "I'm not a link, I'm a guy.", "inspect element? inspect yourself."],
};
const lastLine = {};
function line(kind) {
    const pool = LINES[kind];
    let i = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && i === lastLine[kind]) i = (i + 1) % pool.length;
    lastLine[kind] = i;
    return pool[i];
}
const HOVER_LINES = ["oh hi.", "need something?", "I'm friendly. mostly."];
const IDLE_LINES = ["still reading? respect.", "psst. the projects are the good part.", "I'm just going to hover here. professionally."];

const MENU_HOME = [
    ["now", "what's he building?"],
    ["inference", "show me the best work"],
    ["work", "AI projects"],
    ["contacts", "how do I contact him?"],
    ["sleep", "go sleep, tok"],
];
const MENU_OTHER = [
    ["home:now", "what's he building?"],
    ["home:inference", "show me the best work"],
    ["home:contacts", "how do I contact him?"],
    ["sleep", "go sleep, tok"],
];

// ---------- page geometry ----------
function contentBox() {
    const content = document.querySelector(".page .content");
    if (!content) return null;
    const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
    const r = content.getBoundingClientRect();
    const cs = getComputedStyle(content);
    return {
        left: r.left + parseFloat(cs.paddingLeft) * zoom,
        right: r.right - parseFloat(cs.paddingRight) * zoom,
    };
}

function obstacles() {
    return [...document.querySelectorAll(".bp-piece__art svg, .bp-hero__gpu, .media-header, .bp-note, .header")]
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width && r.height && r.bottom > 0 && r.top < window.innerHeight);
}

// ---------- the creature ----------
function create(createBody) {
    const W = () => document.documentElement.clientWidth;
    const H = () => window.innerHeight;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    // on <html>, outside <body>, so the body's zoom doesn't scale its coordinates
    const el = document.createElement("div");
    el.className = "tok";
    el.innerHTML = `<span class="tok__shadow"></span><canvas class="tok__canvas" aria-hidden="true"></canvas>
        <button type="button" class="tok__hit" aria-label="Tok, the site guide. Click for a tour."></button>
        <span class="tok__zzz" aria-hidden="true">z<i>z</i><b>z</b></span>
        <span class="tok__tag" aria-hidden="true"><svg viewBox="0 0 36 22"><path d="M0 21 L14 3 H36"/></svg><span>tok · <b>idle</b></span></span>`;
    const bubble = document.createElement("div");
    bubble.className = "tok-bubble";
    // the visible bubble types itself out, so it is never announced; a hidden
    // status line gets the whole sentence, and only for what the visitor
    // asked for (clicks, the menu, guided trips), never the automatic remarks
    const sr = document.createElement("span");
    sr.className = "tok-sr";
    sr.setAttribute("role", "status");
    sr.setAttribute("aria-live", "polite");
    bubble.innerHTML = `<p class="tok-bubble__name">tok</p><p class="tok-bubble__text"></p><div class="tok-bubble__menu"></div>`;
    document.documentElement.append(el, bubble, sr);

    const canvas = el.querySelector(".tok__canvas");
    const hit = el.querySelector(".tok__hit");
    const shadow = el.querySelector(".tok__shadow");
    const tagText = el.querySelector(".tok__tag b");
    let tagShown = "idle";
    const textEl = bubble.querySelector(".tok-bubble__text");
    const menuEl = bubble.querySelector(".tok-bubble__menu");

    // the site's own colours, normalised to rgb() through a 2D canvas
    const css = getComputedStyle(document.documentElement);
    const norm = (v, fallback) => {
        const g = document.createElement("canvas").getContext("2d");
        g.fillStyle = fallback;
        g.fillStyle = (v || "").trim() || fallback;
        const c = g.fillStyle; // "#rrggbb" or "rgba(r, g, b, a)"
        if (c.startsWith("#")) {
            const n = parseInt(c.slice(1), 16);
            return `rgb(${n >> 16},${(n >> 8) & 255},${n & 255})`;
        }
        return c.replace(/rgba?\(([^,]+),([^,]+),([^,)]+).*$/, "rgb($1,$2,$3)").replace(/\s/g, "");
    };
    const theme = {
        paper: norm(css.getPropertyValue("--background"), "#141418"),
        line: norm(css.getPropertyValue("--gray"), "#8b8b95"),
        red: norm(css.getPropertyValue("--primary"), "#e8202f"),
        white: norm(css.getPropertyValue("--white"), "#ffffff"),
    };

    let body;
    try {
        body = createBody(canvas, theme);
    } catch {
        el.remove();
        bubble.remove();
        return null; // no WebGL: no Tok
    }

    const s = {
        x: 0, y: 0, vx: 0, vy: 0,
        goal: null, arrive: null,
        mode: "fly", // fly | perch | sleep
        docked: false, canvas: CANVAS_BIG,
        perchUntil: 0, mouse: null, hover: false,
        pokes: 0, lastPoke: 0, line: 0, lastSay: 0, lastActive: performance.now(), idleSaid: false,
        mood: "", moodUntil: 0, lit: 0, sulkUntil: 0, fakeSleepUntil: 0, ignoreUntil: 0, giggleUntil: 0,
        napping: false, awayAt: 0, cooldown: {}, path: null, takeoff: false, landingUntil: 0,
        lastMove: 0, hoverSince: 0, idleLook: null, nextLook: 0, nextTrick: performance.now() + rand(25000, 40000), trickAt: 0, pointing: 0, busyUntil: 0, swoopUntil: 0, groomUntil: 0, nextGroom: performance.now() + rand(6000, 12000),
        last: performance.now(),
    };
    // 3D pose springs
    const pose = {
        yaw: spring(26, 8.5, 0.3), pitch: spring(32, 9), roll: spring(28, 7.5), depth: spring(16, 6.5, 0.4),
        spin: 0, lastYaw: 0.3, hvx: 0, hvy: 0, land: spring(70, 9),
        offX: spring(42, 8), offY: spring(42, 8), // quick hops: dodge, boop
    };
    const botPx = () => s.canvas * 0.48 * (0.62 + pose.depth.x * 0.63);

    // ---------- speech ----------
    let typer = 0, hideTimer = 0;
    function say(text, { ms = 4200, menu = null, announce = false } = {}) {
        clearInterval(typer);
        clearTimeout(hideTimer);
        if (announce) sr.textContent = text;
        s.lastSay = performance.now();
        menuEl.innerHTML = menu
            ? menu.map(([id, label]) => `<button type="button" data-go="${id}">${label}</button>`).join("")
            : "";
        bubble.classList.add("is-open");
        if (reduced) textEl.textContent = text;
        else {
            let i = 0;
            textEl.textContent = "";
            typer = setInterval(() => {
                textEl.textContent = text.slice(0, ++i);
                if (i >= text.length) clearInterval(typer);
            }, TYPE_MS);
        }
        if (!menu) hideTimer = setTimeout(hush, ms + text.length * TYPE_MS);
    }
    function hush() {
        clearInterval(typer);
        bubble.classList.remove("is-open");
        menuEl.innerHTML = "";
    }
    function mood(name, ms = 1400) {
        s.mood = name;
        s.moodUntil = performance.now() + ms;
    }

    // ---------- where to be ----------
    function sizeFor() {
        s.docked = reduced || !fine || !document.documentElement.classList.contains("has-gutters");
        s.canvas = !s.docked ? CANVAS_BIG : W() < 700 ? CANVAS_SMALL : CANVAS_DOCK;
        el.style.setProperty("--tok-canvas", `${s.canvas}px`);
        // 1.5x is plenty for thin lines on a small canvas; saves ~45% of the
        // pixels on 2x and 3x screens
        body.resize(s.canvas, Math.min(window.devicePixelRatio || 1, 1.5));
    }
    function dockSpot() {
        const r = s.canvas * 0.3;
        return { x: W() - r + 4, y: H() - r - 4 };
    }
    function perchSpot(prefer) {
        if (s.docked) return dockSpot();
        const box = contentBox();
        if (!box) return dockSpot();
        const half = s.canvas * 0.33; // wingtips need room
        const sides = [
            [half + 10, box.left - half - 6],
            [box.right + half + 6, W() - half - 6],
        ].filter(([a, b]) => b > a);
        if (!sides.length) return dockSpot();
        const list = obstacles();
        for (let i = 0; i < 24; i++) {
            const side = prefer != null && sides[prefer] ? sides[prefer] : pick(sides);
            const x = rand(side[0], side[1]);
            const y = rand(H() * 0.24, H() * 0.78);
            if (list.some((o) => x + half > o.left && x - half < o.right && y + half > o.top && y - half < o.bottom)) continue;
            if (Math.hypot(x - s.x, y - s.y) < 90 && i < 20) continue;
            return { x, y };
        }
        return dockSpot();
    }
    function flyTo(spot, then) {
        // a flight from rest starts with a take-off (crouch, then lift)
        s.takeoff = !reduced && (s.mode === "perch" || s.mode === "sleep");
        s.path = null; // the curved path is laid out on the next frame
        s.goal = spot;
        s.arrive = then || null;
        s.mode = "fly";
        if (reduced) {
            const g = typeof spot === "function" ? spot() : spot;
            s.x = g.x;
            s.y = g.y;
        }
    }
    function perch(now) {
        s.mode = "perch";
        s.perchUntil = now + rand(10000, 17000);
    }

    // ---------- guiding ----------
    function sectionSpot(sec) {
        const head = sec.querySelector(".bp-sec__head, .h2") || sec;
        const r = head.getBoundingClientRect();
        const box = contentBox();
        if (s.docked || !box) return dockSpot();
        const half = s.canvas * 0.34;
        const x = box.left > half * 2.2
            ? clamp(box.left - half - 4, half, box.left - half * 0.8)
            : clamp(box.right + half + 4, box.right + half * 0.8, W() - half);
        return { x, y: clamp(r.top + r.height / 2 + half * 0.2, half, H() - half) };
    }
    function arriveAt(text, face = "happy") {
        const now = performance.now();
        s.pointing = now + 3400;
        s.swoopUntil = now + 1500; // come close to the screen to present it
        mood(face, 2600);
        say(text, { announce: true });
        perch(now);
    }
    function guideTo(id) {
        const sec = document.getElementById(id);
        if (!sec) return;
        hush();
        s.busyUntil = performance.now() + 4500;
        const top = sec.getBoundingClientRect().top + window.scrollY - 90;
        window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
        said.add(id);
        store.sset("tok-said", [...said].join(","));
        mood("thinking", 6000); // working out where that is
        setTimeout(() => flyTo(() => sectionSpot(sec), () => arriveAt(SECTIONS[id] || "here it is.", id === "contacts" ? "in_love" : "excited")), reduced ? 0 : 250);
    }

    // first time a section scrolls into view, a short comment (rate limited)
    const said = new Set((store.sget("tok-said") || "").split(",").filter(Boolean));
    let io = null;
    function watchSections() {
        if (io) io.disconnect();
        io = new IntersectionObserver((entries) => {
            const now = performance.now();
            for (const e of entries) {
                const id = e.target.id;
                if (!e.isIntersecting || said.has(id) || !SECTIONS[id]) continue;
                if (s.mode === "sleep" || now < s.busyUntil || bubble.classList.contains("is-open")) continue;
                if (now - s.lastSay < 15000) continue;
                said.add(id);
                store.sset("tok-said", [...said].join(","));
                if (!s.docked) flyTo(sectionSpot(e.target), () => perch(performance.now()));
                say(SECTIONS[id]);
                break;
            }
        }, { threshold: 0.4 });
        Object.keys(SECTIONS).forEach((id) => {
            const sec = document.getElementById(id);
            if (sec) io.observe(sec);
        });
    }

    // ---------- sleep ----------
    function sleep() {
        hush();
        mood("sad", 1600);
        store.set("tok-sleep", "1");
        flyTo(dockSpot(), () => {
            s.mode = "sleep";
            el.classList.add("is-sleep");
        });
        say("ok. wake me if you need me.", { ms: 1600, announce: true });
    }
    function wake() {
        store.set("tok-sleep", null);
        el.classList.remove("is-sleep");
        mood("surprised", 900);
        body.kick(1);
        pose.depth.v += 2.5;
        say("I'm up. I'm up. need a tour?", { menu: menuItems(), announce: true });
        perch(performance.now());
    }

    // ---------- pokes ----------
    function menuItems() {
        return document.getElementById("now") ? MENU_HOME : MENU_OTHER;
    }
    // ---------- reactions ----------
    // a reaction is a physical move plus a line from its pool
    const ready = (key, ms) => {
        const now = performance.now();
        if (now < (s.cooldown[key] || 0)) return false;
        s.cooldown[key] = now + ms;
        return true;
    };
    const free = () => s.mode !== "sleep" && !bubble.classList.contains("is-open") && performance.now() > s.busyUntil;
    function knock(power = 1) {
        body.kick(power);
        pose.depth.v -= 3.2 * power;
        pose.yaw.v += rand(-1, 1) * 6 * power;
        pose.roll.v += rand(-1, 1) * 5 * power;
    }
    const act = {
        flinch() { knock(); mood(pick(["surprised", "confused"]), 1300); say(line("flinch"), { ms: 2000, announce: true }); },
        dodge() {
            // hop away from the cursor, then spring back
            const dir = s.mouse ? Math.sign(s.x - s.mouse.x) || 1 : pick([-1, 1]);
            pose.offX.v += dir * 1400;
            pose.offY.v -= 500;
            body.kick(0.6);
            mood("happy", 1400);
            say(line("dodge"), { ms: 1800, announce: true });
        },
        giggle() {
            s.giggleUntil = performance.now() + 1100;
            body.kick(0.5);
            mood("happy", 1600);
            say(line("giggle"), { ms: 2000, announce: true });
        },
        spin() { pose.spin = 13; body.kick(0.7); mood("excited", 1600); say(line("spin"), { ms: 1800, announce: true }); },
        sulk() {
            // turns its back to you
            s.sulkUntil = performance.now() + 2800;
            mood("angry", 2800);
            say(line("sulk"), { ms: 2200, announce: true });
        },
        fakeSleep() {
            s.fakeSleepUntil = performance.now() + 3600;
            say(line("fakeSleep"), { ms: 2400, announce: true });
        },
        boop() {
            // dashes at your cursor and springs back
            const dx = s.mouse ? s.mouse.x - s.x : rand(-1, 1), dy = s.mouse ? s.mouse.y - s.y : rand(-1, 1);
            const m = Math.hypot(dx, dy) || 1;
            pose.offX.v += (dx / m) * 1800;
            pose.offY.v += (dy / m) * 1800;
            pose.depth.v += 3; // lunges toward you too
            body.kick(1);
            s.lit = 1;
            mood("angry", 1500);
            say(line("boop"), { ms: 1800, announce: true });
        },
        dizzy() {
            mood("dizzy", 2600);
            pose.spin = 14;
            say(line("dizzy"), { ms: 1800, announce: true });
            const box = contentBox();
            const otherSide = box && s.x < (box.left + box.right) / 2 ? 1 : 0;
            flyTo(perchSpot(otherSide), () => perch(performance.now()));
        },
        hr() {
            s.ignoreUntil = performance.now() + 9000;
            s.sulkUntil = s.ignoreUntil;
            s.pokes = 0;
            knock(0.6);
            mood("angry", 3000);
            say(line("hr"), { ms: 3000, announce: true });
        },
    };
    // pokes escalate; every few the order shuffles a little so it stays fresh
    const SCRIPT = [null, "flinch", "dodge", "giggle", "spin", "sulk", "fakeSleep", "boop", "dizzy", "hr"];
    function poke() {
        const now = performance.now();
        s.lastActive = now;
        if (s.mode === "sleep") return wake();
        if (s.napping) return wakeNap();
        // fake sleep busted
        if (now < s.fakeSleepUntil) {
            s.fakeSleepUntil = 0;
            knock(1.2);
            mood("surprised", 1200);
            return say(line("fakeSleepWoken"), { ms: 2200, announce: true });
        }
        // giving you the silent treatment
        if (now < s.ignoreUntil) {
            knock(0.4);
            return say(line("ignore"), { ms: 1500, announce: true });
        }

        s.pokes = now - s.lastPoke < 5000 ? s.pokes + 1 : 1;
        s.lastPoke = now;

        if (s.pokes === 1) {
            knock(0.6);
            if (!bubble.classList.contains("is-open")) {
                mood("happy", 1600);
                return say("hey! I'm tok. I live here. want a tour?", { menu: menuItems(), announce: true });
            }
            return act.flinch();
        }
        let move = SCRIPT[Math.min(s.pokes, SCRIPT.length - 1)];
        // a little unpredictability in the middle of the script
        if (s.pokes >= 2 && s.pokes <= 5 && Math.random() < 0.3) move = pick(["flinch", "dodge", "giggle", "spin"]);
        act[move]();
    }
    function wakeNap() {
        s.napping = false;
        knock(0.8);
        mood("surprised", 1200);
        say(line("nap"), { ms: 2200 });
    }

    hit.addEventListener("click", poke);
    hit.addEventListener("dblclick", () => {
        // the two clicks already counted as pokes; a double-click is a trick instead
        s.pokes = Math.max(0, s.pokes - 2);
        s.trickAt = performance.now();
        mood("excited", 1400);
        say(line("dblclick"), { ms: 1600, announce: true });
    });
    hit.addEventListener("contextmenu", (e) => {
        e.preventDefault(); // only on Tok itself, never the page
        knock(0.5);
        mood("confused", 1600);
        say(line("context"), { ms: 2200, announce: true });
    });
    // shaking the cursor near it
    let lastPt = null;
    window.addEventListener("pointermove", (e) => {
        const now = performance.now();
        if (lastPt && now - lastPt.t > 0) {
            const v = Math.hypot(e.clientX - lastPt.x, e.clientY - lastPt.y) / ((now - lastPt.t) / 1000);
            const near = Math.hypot(e.clientX - s.x, e.clientY - s.y) < 230;
            if (v > 3200 && near && free() && ready("shake", 12000)) {
                pose.offX.v += Math.sign(s.x - e.clientX || 1) * 900;
                body.kick(0.6);
                mood("surprised", 1400);
                say(line("shake"), { ms: 2000 });
            }
        }
        lastPt = { x: e.clientX, y: e.clientY, t: now };
        if (s.napping) wakeNap();
    }, { passive: true });
    // scrolling really fast
    let lastScroll = { y: window.scrollY, t: performance.now() };
    window.addEventListener("scroll", () => {
        const now = performance.now(), dt = (now - lastScroll.t) / 1000;
        if (dt > 0.03) {
            const v = Math.abs(window.scrollY - lastScroll.y) / dt;
            if (v > 5000 && free() && ready("scroll", 30000)) {
                mood("dizzy", 1600);
                say(line("scroll"), { ms: 2200 });
            }
            lastScroll = { y: window.scrollY, t: now };
        }
        if (s.napping) wakeNap();
    }, { passive: true });
    // copying text from the page
    document.addEventListener("copy", () => {
        if (s.mode === "sleep" || !ready("copy", 20000)) return;
        mood("thinking", 1200);
        setTimeout(() => mood("happy", 1500), 1200);
        say(line("copy"), { ms: 2400 });
    });
    // leaving the tab and coming back
    document.addEventListener("visibilitychange", () => {
        const now = performance.now();
        if (document.hidden) s.awayAt = now;
        else if (s.awayAt && now - s.awayAt > 20000 && s.mode !== "sleep" && ready("back", 60000)) {
            mood("excited", 1800);
            setTimeout(() => say(line("back"), { ms: 2400 }), 400);
        }
    });
    hit.addEventListener("pointerenter", () => {
        s.hover = true;
        s.hoverSince = performance.now();
        if (s.mode !== "sleep" && !bubble.classList.contains("is-open") && performance.now() - s.lastSay > 6000) {
            say(pick(HOVER_LINES), { ms: 1200 });
        }
    });
    hit.addEventListener("pointerleave", () => { s.hover = false; });
    bubble.addEventListener("click", (e) => {
        const b = e.target.closest("[data-go]");
        if (!b) return;
        const go = b.dataset.go;
        s.lastActive = performance.now();
        if (go === "sleep") return sleep();
        if (go.startsWith("home:")) {
            store.sset("tok-goto", go.slice(5));
            window.location.href = "/";
            return;
        }
        guideTo(go);
    });
    window.addEventListener("pointermove", (e) => {
        s.mouse = { x: e.clientX, y: e.clientY };
        s.lastMove = performance.now();
        s.lastActive = performance.now();
    }, { passive: true });
    window.addEventListener("scroll", () => { s.lastActive = performance.now(); }, { passive: true });
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") hush();
    });

    // ---------- start ----------
    sizeFor();
    if (store.get("tok-sleep")) {
        const d = dockSpot();
        s.x = d.x;
        s.y = d.y;
        s.mode = "sleep";
        el.classList.add("is-sleep");
    } else {
        s.x = s.docked ? dockSpot().x : rand(W() * 0.15, W() * 0.85);
        s.y = s.docked ? H() + 120 : -140;
        const goto = store.sget("tok-goto");
        store.sset("tok-goto", null);
        if (goto) setTimeout(() => guideTo(goto), 400);
        else {
            flyTo(perchSpot(), () => {
                perch(performance.now());
                if (!store.sget("tok-greeted")) {
                    store.sset("tok-greeted", "1");
                    s.swoopUntil = performance.now() + 1400;
                    mood("happy", 1800);
                    say("hi, I'm tok. I live here. click me if you want a tour.", { ms: 3800 });
                }
            });
        }
        if (reduced) {
            const d = dockSpot();
            s.x = d.x;
            s.y = d.y;
        }
    }

    let resizeTimer = 0;
    window.addEventListener("resize", () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
            sizeFor();
            if (s.mode === "sleep") {
                const d = dockSpot();
                s.x = d.x;
                s.y = d.y;
            } else flyTo(perchSpot(), () => perch(performance.now()));
        }, 200);
    });

    // ---------- frame ----------
    const prev = { x: s.x, y: s.y, vx: 0, vy: 0, ax: 0, ay: 0 };
    let lastRender = 0;
    function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - s.last) / 1000);
        s.last = now;
        const t = now / 1000;
        let flying = false;

        if (s.mode === "fly" && s.goal) {
            // motion blueprint: take off -> fly a curved, eased arc -> land.
            // Position comes from the path, velocity from the position, so
            // the heading, bank and limb physics all follow one smooth curve.
            const g = typeof s.goal === "function" ? s.goal() : s.goal;
            if (!s.path) {
                const d0 = Math.hypot(g.x - s.x, g.y - s.y);
                const TO = s.takeoff ? 340 : 0;
                s.path = {
                    ox: s.x, oy: s.y, sx: s.x, sy: s.y - (s.takeoff ? 30 : 0),
                    side: Math.random() < 0.5 ? -1 : 1, arc: Math.min(170, d0 * 0.24),
                    t0: now + TO, dur: clamp(d0 / 470, 0.55, 2.3) * 1000,
                };
            }
            const P = s.path;
            let x, y;
            if (now < P.t0) {
                // take off: a quick crouch, then lift straight up
                const u = 1 - (P.t0 - now) / 340;
                const lift = clamp((u - 0.25) / 0.75, 0, 1);
                x = P.ox;
                y = P.oy + (u < 0.25 ? Math.sin((Math.PI * u) / 0.25) * 7 : 0) - 30 * lift * lift * (3 - 2 * lift);
            } else {
                const u = clamp((now - P.t0) / P.dur, 0, 1);
                const e = u * u * u * (u * (u * 6 - 15) + 10); // smootherstep: soft start, soft stop
                const dx = g.x - P.sx, dy = g.y - P.sy, d = Math.hypot(dx, dy) || 1;
                const nx = -dy / d, ny = dx / d;
                // a lazy arc that rises a little mid-flight
                const cx = (P.sx + g.x) / 2 + nx * P.arc * P.side;
                const cy = (P.sy + g.y) / 2 + ny * P.arc * P.side - d * 0.1;
                const a = 1 - e;
                x = a * a * P.sx + 2 * a * e * cx + e * e * g.x;
                y = a * a * P.sy + 2 * a * e * cy + e * e * g.y;
                const flutter = Math.sin(Math.PI * e) * Math.sin(t * 5) * 5; // organic, never at the ends
                x += nx * flutter;
                y += ny * flutter;
                if (u >= 1) {
                    x = g.x;
                    y = g.y;
                    // land: a soft touchdown with a little spring settle
                    pose.land.v += 160;
                    s.landingUntil = now + 380;
                    s.path = null;
                    const then = s.arrive;
                    s.arrive = null;
                    s.goal = null;
                    s.mode = "perch";
                    if (then) then();
                    else perch(now);
                }
            }
            if (dt > 0) {
                s.vx += ((x - s.x) / dt - s.vx) * 0.5;
                s.vy += ((y - s.y) / dt - s.vy) * 0.5;
            }
            s.x = x;
            s.y = y;
            flying = s.mode === "fly";
        } else {
            s.vx *= 0.85;
            s.vy *= 0.85;
            if (s.mode === "perch") {
                if (!s.docked && now > s.perchUntil && now > s.busyUntil && !bubble.classList.contains("is-open")) {
                    flyTo(perchSpot(), () => perch(performance.now()));
                }
                // nobody around for a while: it dozes off (any movement wakes it)
                if (!s.napping && now - s.lastActive > 90000 && !bubble.classList.contains("is-open")) s.napping = true;
                if (!s.idleSaid && now - s.lastActive > 45000) {
                    s.idleSaid = true;
                    mood("thinking", 3500);
                    say(pick(IDLE_LINES));
                }
                if (now > s.nextGroom) {
                    s.groomUntil = now + rand(1200, 2200);
                    s.nextGroom = now + rand(9000, 16000);
                }
                // cursor still for a while: look around on its own
                if (now - s.lastMove > 3000 && now > s.nextLook) {
                    s.idleLook = { x: s.x + rand(-500, 500), y: s.y + rand(-260, 260) };
                    s.nextLook = now + rand(2200, 4800);
                }
                if (now - s.lastMove < 300) s.idleLook = null;
                // now and then, a little barrel roll for fun
                if (now > s.nextTrick && !s.hover && now > s.moodUntil && !bubble.classList.contains("is-open")) {
                    s.trickAt = now;
                    s.nextTrick = now + rand(30000, 50000);
                }
                // hovered for a while: it falls for you
                if (s.hover && now - s.hoverSince > 2600 && s.mood !== "in_love") mood("in_love", 2600);
            }
        }

        const sleeping = s.mode === "sleep";
        const litT = s.hover ? 1 : now < s.swoopUntil || now < s.pointing ? 0.6 : 0;
        s.lit += (litT - s.lit) * Math.min(1, 6 * dt);
        const dozing = s.napping || now < s.fakeSleepUntil;
        const moodNow = sleeping || dozing ? "sleep" : now < s.moodUntil ? s.mood : s.hover ? "happy" : "";
        el.classList.toggle("is-flying", flying);
        // the leader-line label reads out its state, like the GPU diagram's callouts
        const tag = sleeping ? "sleeping" : s.napping ? "napping" : now < s.fakeSleepUntil ? "sleeping, apparently"
            : now < s.ignoreUntil ? "not talking" : now < s.sulkUntil ? "sulking"
            : flying ? "flying" : moodNow ? moodNow.replace("_", " ") : "idle";
        if (tag !== tagShown) {
            tagShown = tag;
            tagText.textContent = tag;
        }
        el.classList.toggle("is-docked", s.docked);
        const speed = clamp(Math.hypot(s.vx, s.vy) / 620, 0, 1);

        // barrel roll trick: a hop with a full roll
        let trickRoll = 0, trickHop = 0;
        if (s.trickAt && now - s.trickAt < 900) {
            const p = (now - s.trickAt) / 900;
            trickRoll = p * p * (3 - 2 * p) * Math.PI * 2;
            trickHop = Math.sin(Math.PI * p) * 16;
        } else s.trickAt = 0;

        // ---- 3D pose targets ----
        const box = contentBox();
        const towardContent = box && s.x < (box.left + box.right) / 2 ? 1 : -1;
        pose.hvx += (s.vx - pose.hvx) * Math.min(1, 4 * dt);
        pose.hvy += (s.vy - pose.hvy) * Math.min(1, 4 * dt);
        let yawT, pitchT, rollT, depthT;
        if (sleeping) {
            yawT = 0.35; pitchT = 0.3; depthT = 0.35;
        } else if (flying) {
            // turn to show its side in the direction of travel
            // face the real direction of travel: down the screen = toward us,
            // up the screen = away from us (its back shows), sideways = profile.
            // The heading comes from a smoothed velocity so it never snaps.
            yawT = Math.hypot(pose.hvx, pose.hvy) > 40 ? Math.atan2(pose.hvx, pose.hvy) : pose.yaw.x;
            pitchT = 0.3 * speed; // lean into its own direction of travel
            depthT = 0.2 + (1 - speed) * 0.25; // travelling: further from the screen
        } else {
            const lookAt = s.idleLook || s.mouse;
            const look = lookAt ? clamp((lookAt.x - s.x) / 500, -1, 1) * 0.45 : 0;
            yawT = now < s.sulkUntil ? Math.PI : now < s.pointing ? towardContent * 0.75 : look;
            const target = s.mouse && !s.idleLook ? s.mouse : s.idleLook;
            pitchT = 0.05 + (target ? clamp((target.y - s.y) / 1500, -0.12, 0.12) : 0);
            depthT = now < s.swoopUntil ? 1 : s.hover ? 0.78 : now < s.pointing ? 0.68 : 0.45;
            // posture per emotion: hang the head when sad, lean in when angry,
            // come closer when excited or in love, back off when sad
            const POSE = {
                sad: [0.22, -0.12], angry: [0.14, 0.2], excited: [-0.06, 0.18], in_love: [-0.08, 0.2],
                thinking: [0.08, 0], surprised: [-0.1, 0.1], happy: [-0.04, 0.05],
            }[moodNow];
            if (POSE) { pitchT += POSE[0]; depthT += POSE[1]; }
        }
        if (reduced) depthT = 0.5;
        // dizzy spin decays; bank into turns from the yaw rate
        if (pose.spin) {
            pose.yaw.x += pose.spin * dt;
            pose.spin *= 1 - Math.min(1, dt * 1.6);
            if (Math.abs(pose.spin) < 0.2) {
                pose.spin = 0;
                pose.yaw.x = wrapAngle(pose.yaw.x);
            }
        }
        // always turn the short way round (no full spins when crossing behind)
        yawT = pose.yaw.x + wrapAngle(yawT - pose.yaw.x);
        const yaw = step(pose.yaw, yawT, dt);
        const yawRate = (yaw - pose.lastYaw) / (dt || 1);
        pose.lastYaw = yaw;
        rollT = sleeping ? 0.05 : clamp(-yawRate * 0.12 - s.vx / 4000, -0.45, 0.45);
        if (!flying && moodNow === "confused") rollT += 0.12;
        if (!flying && moodNow === "in_love") rollT += Math.sin(t * 1.6) * 0.1;
        const pitch = step(pose.pitch, pitchT, dt);
        const roll = step(pose.roll, rollT, dt) + trickRoll;
        const depth = clamp(step(pose.depth, depthT, dt), -0.2, 1.25);
        const scale = 0.62 + depth * 0.63;

        // body language: each emotion has its own hover rhythm and posture
        //   amp/freq: bob, dy: sits higher or lower, sway: side to side
        const BODY = {
            happy: { amp: 7, freq: 3.2 }, excited: { amp: 9, freq: 5.5 }, in_love: { amp: 6, freq: 2, sway: 5 },
            angry: { amp: 3, freq: 7 }, sad: { amp: 2, freq: 1.2, dy: 14 }, thinking: { amp: 3, freq: 1.4 },
            confused: { amp: 4, freq: 2.4, sway: 4 }, surprised: { amp: 2, freq: 9, dy: -10 }, dizzy: { amp: 5, freq: 3, sway: 7 },
        };
        const bodyMood = BODY[moodNow] || { amp: 5, freq: 2.1 };
        let bob = 0, swayX = 0;
        if (!reduced && !sleeping) {
            if (flying) bob = Math.sin(t * 6) * 3;
            else {
                bob = Math.sin(t * bodyMood.freq) * bodyMood.amp + (bodyMood.dy || 0);
                swayX = Math.sin(t * bodyMood.freq * 0.5) * (bodyMood.sway || 0);
            }
        }
        bob -= trickHop;
        if (now < s.giggleUntil) bob += Math.sin(t * 42) * 3; // giggling
        bob += step(pose.land, 0, dt); // landing settle
        const px = s.x + swayX + step(pose.offX, 0, dt), py = s.y + bob + step(pose.offY, 0, dt);
        if (dt > 0) {
            const nvx = (px - prev.x) / dt, nvy = (py - prev.y) / dt;
            const k = Math.min(1, 14 * dt);
            prev.ax += ((nvx - prev.vx) / dt - prev.ax) * k;
            prev.ay += ((nvy - prev.vy) / dt - prev.ay) * k;
            prev.vx = nvx;
            prev.vy = nvy;
        }
        prev.x = px;
        prev.y = py;

        // gaze: the angle to the cursor, relative to where the body faces
        let gazeX = 0, gazeY = 0;
        const gazeAt = s.idleLook || s.mouse;
        if (gazeAt && !sleeping) {
            const wy = Math.atan2(gazeAt.x - s.x, 500);
            gazeX = clamp((wy - yaw) / 0.6, -1, 1);
            gazeY = clamp((gazeAt.y - (s.y - botPx() * 0.3)) / 400, -1, 1);
        }

        // draw only as often as it needs: every frame while it moves or
        // reacts, 30fps while it calmly hovers, 10fps asleep, 4fps with
        // reduced motion. The limbs integrate the real time since the last
        // draw, so their physics stay the same at any rate.
        const busy = flying || s.hover || now < s.moodUntil || now < s.pointing || now < s.landingUntil || s.trickAt;
        const every = reduced ? 250 : sleeping ? 100 : busy ? 0 : 33;
        if (now - lastRender >= every) {
            const bodyDt = reduced ? 0.016 : Math.min(0.05, (now - (lastRender || now)) / 1000) || dt;
            lastRender = now;
            body.update({
                dt: bodyDt, t, yaw, pitch, roll, scale,
                flying, sleep: sleeping || dozing, speed,
                ax: prev.ax, ay: prev.ay, gazeX, gazeY,
                pointing: now < s.pointing, grooming: now < s.groomUntil && !flying,
                mood: moodNow, lit: s.lit, curious: s.hover && !flying,
                landing: now < s.landingUntil, takeoff: !!(s.path && now < s.path.t0),
            });
        }

        // place the canvas, the click target, the shadow
        const S = s.canvas;
        el.style.transform = `translate3d(${(s.x - S / 2).toFixed(1)}px, ${(py - S / 2).toFixed(1)}px, 0)`;
        const hs = S * 0.34 * scale;
        hit.style.width = hit.style.height = `${hs.toFixed(0)}px`;
        // higher above the page (closer to us) = shadow further down and softer
        const lift = clamp(depth, 0, 1.2);
        shadow.style.transform = `translate(-50%, ${(S * 0.2 + lift * S * 0.12 - bob).toFixed(1)}px) scale(${(0.7 + lift * 0.6).toFixed(3)}, ${(0.7 + lift * 0.3).toFixed(3)})`;
        shadow.style.opacity = (0.75 - lift * 0.35).toFixed(3);

        // keep the bubble beside the head, on the roomier side, inside the screen
        if (bubble.classList.contains("is-open")) {
            const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
            const b = botPx();
            const right = s.x < W() / 2;
            // never under the fixed header (it sits above the bubble)
            const header = document.querySelector(".header");
            const topMin = (header ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + 8;
            let bx = right ? s.x + b * 0.45 : s.x - b * 0.45 - bw;
            let by = py - b * 0.55 - bh * 0.3;
            // no room above the head: sit beside it at body height, or below it
            if (by < topMin) by = py - bh * 0.5;
            if (by < topMin) by = py + b * 0.5;
            if (s.docked) {
                bx = W() - bw - 12;
                by = s.y - b * 0.7 - bh;
            }
            bubble.style.transform = `translate3d(${clamp(bx, 8, W() - bw - 8).toFixed(1)}px, ${clamp(by, topMin, Math.max(topMin, H() - bh - 8)).toFixed(1)}px, 0)`;
        }
    }
    requestAnimationFrame(frame);

    return { watchSections };
}

export default function initTok() {
    if (tok) return tok.watchSections(); // sections change on re-render
    if (loading) return;
    loading = true;
    // three.js loads only once the page is done and the browser is idle
    const go = () => import(/* webpackChunkName: "tok3d" */ "./tok3d")
        .then((m) => {
            tok = create(m.createBody);
            if (tok) tok.watchSections();
        })
        .catch(() => { /* offline or no WebGL: the site works without Tok */ });
    const idle = (cb) => (window.requestIdleCallback ? window.requestIdleCallback(cb, { timeout: 2500 }) : setTimeout(cb, 1200));
    if (document.readyState === "complete") idle(go);
    else window.addEventListener("load", () => idle(go), { once: true });
}
