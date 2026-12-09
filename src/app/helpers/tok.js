// Tok: a small robotic bug that lives on the site and acts as its guide.
// It perches in the empty side space, flies to sections on request, points
// at them and explains them, comments the first time you reach a section,
// and reacts when you play with it: pokes escalate through stunts and moods
// (and too many make it run away), rubbing the cursor over it makes it purr,
// you can grab it and throw it, and typing "tok" calls it. It also notices you
// (a double-take when the cursor comes back, shy when stared at, leaning in
// toward links you hover), dances when left alone, and can beep (off unless
// the visitor turns it on in its menu).
//
// The body is real 3D (helpers/tok3d.js, three.js, loaded after the page is
// idle), or a flat 2D drawing without WebGL (helpers/tok2d.js). This file
// moves it around the screen and drives its 3D pose with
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
    bounce: ["boing.", "I bounce back. it's a whole thing.", "rubber legs. don't ask.", "boing boing. ok, done."],
    flip: ["backflip. you're welcome.", "stuck the landing.", "10 out of 10. the judges agree.", "did you see that? did you?"],
    tumble: ["whoa whoa whoa.", "gravity is a scheduling bug.", "ok. ow. ok.", "I meant to do that."],
    shakeOff: ["brrrr. shaking it off.", "ok. reset. clean slate.", "fine. I'm fine. totally fine."],
    zoomies: ["ZOOMIES.", "can't stop. won't stop.", "too much caffeine in the firmware.", "wheeeeee."],
    zoomiesEnd: ["pant pant. worth it.", "ok. I'm good. that was a lot.", "I regret nothing."],
    flee: ["nope. I'm out.", "personal space, please.", "too much. bye.", "you poke, I run. that's the deal."],
    chase: ["stop chasing me!", "I'm faster than your cursor.", "nope nope nope.", "can't catch me."],
    truce: ["ok. truce?", "fine. you win.", "are we cool now?"],
    grabbed: ["hey! put me down!", "whoa, where are we going?", "I'm not a cursor toy.", "this is kidnapping."],
    swung: ["wheee!", "ok this is kind of fun.", "faster! no, slower!"],
    thrown: ["aaaaa!", "weeeee!", "I CAN FLY. oh wait, I can."],
    thrownLand: ["ow. ok. I'm fine.", "10 points for distance.", "gravity, my old friend.", "again! no. wait."],
    putDown: ["thanks for the lift.", "nice place. I'll stay a bit.", "ok, I'm here now."],
    dance: ["nobody's watching, right?", "dance break.", "this is my idle animation. it slaps."],
    called: ["you called?", "that's my name. don't wear it out.", "yes? I'm here."],
    konami: ["cheat code accepted. infinite backflips.", "up up down down. a person of culture, I see."],
    pet: ["ooh. yes. right there.", "prrrr. robots can purr, look it up.", "ok. you can stay.", "my favourite kind of input."],
};
const KONAMI = "ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a";
const STUNT_TAG = { dance: "dancing", getup: "pulling itself together", bounce: "boing", flip: "showing off", tumble: "tumbling", shake: "shaking it off", zoomies: "zoomies" };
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
        dtake: 0, dtakeHit: false, lean: 0, leanUntil: 0, danced: false, beeps: store.get("tok-beeps") === "1",
        stunt: null, purrUntil: 0, pantUntil: 0, drag: null, thrownAt: 0, throwRoll: 0, taps: [], px: 0, py: 0, skipPoke: 0, fast: false, waryUntil: 0, chases: 0,
        lastMove: 0, hoverSince: 0, idleLook: null, nextLook: 0, nextTrick: performance.now() + rand(25000, 40000), trickAt: 0, pointing: 0, busyUntil: 0, swoopUntil: 0, groomUntil: 0, nextGroom: performance.now() + rand(6000, 12000),
        last: performance.now(),
    };
    // 3D pose springs
    const pose = {
        yaw: spring(26, 8.5, 0.3), pitch: spring(32, 9), roll: spring(28, 7.5), depth: spring(16, 6.5, 0.4),
        spin: 0, lastYaw: 0.3, hvx: 0, hvy: 0, land: spring(70, 9),
        offX: spring(42, 8), offY: spring(42, 8), // quick hops: dodge, boop
        squash: spring(260, 13), // squash (+) and stretch (-): landings, stunts
    };
    const botPx = () => s.canvas * 0.48 * (0.62 + pose.depth.x * 0.63);

    // ---------- speech ----------
    let typer = 0, hideTimer = 0;
    function say(text, { ms = 4200, menu = null, announce = false } = {}) {
        clearInterval(typer);
        clearTimeout(hideTimer);
        if (announce) sr.textContent = text;
        beep(performance.now() < s.moodUntil ? s.mood : "");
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
        if (s.stunt) endStunt(); // a trip cuts a trick short, smoothly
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
        setTimeout(() => flyTo(() => sectionSpot(sec), () => {
            arriveAt(SECTIONS[id] || "here it is.", id === "contacts" ? "in_love" : "excited");
            // a little victory hop at the contact section
            if (id === "contacts" && canStunt()) setTimeout(() => { if (!s.stunt && s.mode === "perch") startStunt("bounce"); }, 250);
        }), reduced ? 0 : 250);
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
        const base = document.getElementById("now") ? MENU_HOME : MENU_OTHER;
        // the beeps toggle sits just above "go sleep"
        return [...base.slice(0, -1), ["beeps", s.beeps ? "mute your beeps" : "let me hear you beep"], base[base.length - 1]];
    }
    // ---------- beeps: off unless the visitor turns them on in the menu ----------
    let audio = null;
    const TUNES = {
        happy: [700, 1100], excited: [800, 1300, 1000, 1500], sad: [620, 380], angry: [220, 180, 220],
        surprised: [500, 1600], in_love: [900, 1200, 900], dizzy: [1000, 600, 900, 500], thinking: [600, 650], confused: [700, 500, 800],
    };
    function beep(kind) {
        if (!s.beeps || document.hidden) return;
        try {
            audio ||= new (window.AudioContext || window.webkitAudioContext)();
            if (audio.state === "suspended") audio.resume();
            let at = audio.currentTime + 0.01;
            for (const f of TUNES[kind] || [rand(600, 900), rand(900, 1300)]) {
                const o = audio.createOscillator(), gain = audio.createGain();
                o.type = kind === "angry" ? "square" : "triangle";
                o.frequency.setValueAtTime(f, at);
                o.frequency.exponentialRampToValueAtTime(f * rand(0.9, 1.15), at + 0.06);
                gain.gain.setValueAtTime(0.0001, at);
                gain.gain.exponentialRampToValueAtTime(0.05, at + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
                o.connect(gain).connect(audio.destination);
                o.start(at);
                o.stop(at + 0.08);
                at += 0.075;
            }
        } catch { /* no audio: stay quiet */ }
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
            // turns its back on you: hurt or cross, depending on the day
            s.sulkUntil = performance.now() + 2800;
            mood(pick(["sad", "angry"]), 2800);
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
    // ---------- stunts: short physical tricks, like a pet showing off ----------
    // A stunt owns a few extra offsets while it runs: x/y in px, extra pitch
    // and roll, a yaw to hold, squash and stretch. When it ends, whatever
    // offset is left goes to the hop springs, so Tok eases home from there.
    const smooth = (u) => u * u * (3 - 2 * u);
    const STUNT_MS = { bounce: 1800, flip: 1000, tumble: 1700, shake: 900, zoomies: 2600, dance: 3200, getup: 1000 };
    const canStunt = () => !reduced && s.mode !== "fly" && s.mode !== "sleep";
    function startStunt(kind, opts = {}) {
        const now = performance.now();
        // a stunt over a stunt: keep where the last one left the body
        if (s.stunt) endStunt();
        s.stunt = { kind, t0: now, ox: 0, oy: 0, vx: 0, vy: 0, lx: 0, ly: 0, pvx: 0, pvy: 0, ...opts };
        s.busyUntil = Math.max(s.busyUntil, now + STUNT_MS[kind] + 400);
    }
    function endStunt() {
        const st = s.stunt;
        if (!st) return;
        pose.offX.x += st.ox;
        pose.offY.x += st.oy;
        s.stunt = null;
        if (st.then) st.then();
    }
    const NONE = { ox: 0, oy: 0, pitch: 0, roll: 0, yaw: null, yawAdd: 0, squash: 0, fly: false, speed: 0 };
    function stuntFrame(now, dt) {
        const st = s.stunt;
        if (!st) return NONE;
        const out = { ...NONE };
        const ms = now - st.t0, u = clamp(ms / STUNT_MS[st.kind], 0, 1);
        const k = s.canvas / CANVAS_BIG; // smaller moves when docked and small
        const land = (power) => { pose.squash.v += power; body.kick(power / 14); };
        let done = u >= 1;

        if (st.kind === "bounce") {
            // a rubber ball: crouch, launch, then each bounce loses half its speed
            if (ms < 130) out.squash = 0.24;
            else {
                if (!st.launched) { st.launched = true; st.vy = -950 * Math.sqrt(k); pose.squash.v -= 5; }
                st.vy += 3400 * dt;
                st.oy += st.vy * dt;
                if (st.oy > 0 && st.vy > 0) {
                    land(Math.min(9, st.vy * 0.011));
                    st.oy = 0;
                    st.vy *= -0.5;
                    if (st.vy > -170) { st.vy = 0; st.rest = st.rest || now; }
                }
                if (st.rest) done = now - st.rest > 250;
                out.squash = clamp(-Math.abs(st.vy) / 5200, -0.2, 0);
                out.roll = Math.sin(ms / 70) * 0.06 * (st.rest ? 0 : 1);
            }
            out.oy = st.oy;
        } else if (st.kind === "flip") {
            // backflip, turned side-on so you can actually see it go round
            out.yaw = st.side * 1.25;
            if (u < 0.17) out.squash = 0.26;
            else {
                const a = clamp((u - 0.17) / 0.66, 0, 1);
                out.oy = -Math.sin(Math.PI * a) * 95 * k;
                out.pitch = -Math.PI * 2 * smooth(a);
                out.squash = -0.14 * Math.sin(Math.PI * a);
                if (a >= 1 && !st.landed) { st.landed = true; land(8); }
            }
        } else if (st.kind === "tumble") {
            // knocked over: an arc away from the cursor, rolling twice, then a
            // wet-dog shake to pull itself together
            const T = (2 * 620) / 2600; // time in the air
            const air = Math.min(ms / 1000, T);
            out.ox = st.dir * st.dist * (air / T);
            out.oy = -620 * air + 0.5 * 2600 * air * air;
            out.roll = -st.dir * Math.PI * 4 * smooth(air / T);
            out.squash = ms / 1000 < T ? -0.1 : 0;
            if (ms / 1000 >= T) {
                if (!st.landed) {
                    st.landed = true;
                    land(10);
                    mood("happy", 1600);
                    say(line("shakeOff"), { ms: 1600 });
                }
                const v = (ms / 1000 - T) / 0.9; // the shake
                if (v < 1) {
                    const fade = Math.pow(1 - v, 1.4);
                    out.yawAdd = Math.sin(ms / 25) * 0.55 * fade;
                    out.roll += Math.sin(ms / 25 + 0.8) * 0.18 * fade;
                    out.squash = Math.sin(ms / 25) * 0.05 * fade;
                    if (now > (st.kickAt || 0)) { body.kick(0.3); st.kickAt = now + 140; }
                }
            }
        } else if (st.kind === "dance") {
            // a little groove in mid-air: side to side, bopping, wiggling
            const sec = ms / 1000;
            const fade = Math.min(1, u * 6, (1 - u) * 6); // eases in and out
            out.ox = Math.sin(sec * Math.PI * 2.2) * 12 * k * fade;
            out.oy = -(0.5 + 0.5 * Math.sin(sec * Math.PI * 4.4)) * 8 * k * fade;
            out.yawAdd = Math.sin(sec * Math.PI * 1.1) * 0.5 * fade;
            out.roll = Math.sin(sec * Math.PI * 2.2) * 0.14 * fade;
            out.squash = Math.sin(sec * Math.PI * 4.4) * 0.05 * fade;
            if (now > (st.kickAt || 0)) { body.kick(0.25); st.kickAt = now + 450; }
        } else if (st.kind === "getup") {
            // dazed after a hard landing: slumped and low, then it pulls itself together
            const e = smooth(u);
            out.pitch = (1 - e) * 0.7;
            out.oy = (1 - e) * 16 * k;
            out.squash = (1 - e) * 0.16;
            out.roll = Math.sin(ms / 140) * 0.12 * (1 - e);
        } else if (st.kind === "shake") {
            const fade = Math.pow(1 - u, 1.4);
            out.yawAdd = Math.sin(ms / 25) * 0.55 * fade;
            out.roll = Math.sin(ms / 25 + 0.8) * 0.18 * fade;
            out.squash = Math.sin(ms / 25) * 0.05 * fade;
            if (now > (st.kickAt || 0)) { body.kick(0.3); st.kickAt = now + 140; }
        } else if (st.kind === "zoomies") {
            // pet zoomies: two fast figure eights around its spot, then panting
            const R = Math.pow(Math.sin(Math.PI * u), 0.6);
            const th = Math.PI * 2 * 2 * smooth(u);
            out.ox = 150 * k * R * Math.sin(th);
            out.oy = 110 * k * R * Math.sin(th) * Math.cos(th);
            out.fly = true;
        }

        // heading from its own motion, for the stunts that travel
        if (dt > 0) {
            const f = Math.min(1, 10 * dt);
            st.pvx += ((out.ox - st.lx) / dt - st.pvx) * f;
            st.pvy += ((out.oy - st.ly) / dt - st.pvy) * f;
        }
        st.lx = out.ox;
        st.ly = out.oy;
        out.speed = clamp(Math.hypot(st.pvx, st.pvy) / 620, 0, 1);
        if (out.fly && Math.hypot(st.pvx, st.pvy) > 60) out.yaw = Math.atan2(st.pvx, st.pvy);
        st.ox = out.ox;
        st.oy = out.oy;
        if (done) {
            // the springs take over the offset from this frame on, so it
            // must not be added a second time here
            endStunt();
            out.ox = out.oy = 0;
        }
        return out;
    }
    Object.assign(act, {
        bounce() {
            if (!canStunt()) return act.flinch();
            startStunt("bounce");
            mood("happy", 1800);
            say(line("bounce"), { ms: 1800, announce: true });
        },
        flip() {
            if (!canStunt()) return act.spin();
            startStunt("flip", { side: s.mouse && s.mouse.x < s.x ? -1 : 1 });
            mood("excited", 1500);
            say(line("flip"), { ms: 1800, announce: true });
        },
        tumble() {
            if (!canStunt()) return act.flinch();
            // away from the cursor, unless that would leave the screen
            let dir = s.mouse ? Math.sign(s.x - s.mouse.x) || 1 : pick([-1, 1]);
            const room = (d) => (d > 0 ? W() - 70 - s.x : s.x - 70);
            if (room(dir) < 120) dir = -dir;
            startStunt("tumble", { dir, dist: clamp(room(dir), 0, 260 * (s.canvas / CANVAS_BIG)) });
            mood("dizzy", 1300);
            say(line("tumble"), { ms: 1300, announce: true });
        },
        shake() {
            if (!canStunt()) return act.giggle();
            startStunt("shake");
            mood("confused", 1200);
            say(line("shakeOff"), { ms: 1600, announce: true });
        },
        zoomies() {
            if (!canStunt()) return act.spin();
            startStunt("zoomies", {
                then: () => {
                    s.pantUntil = performance.now() + 2000;
                    mood("happy", 2200);
                    say(line("zoomiesEnd"), { ms: 2000 });
                },
            });
            mood("excited", 2600);
            say(line("zoomies"), { ms: 1800, announce: true });
        },
    });

    // petting: the cursor rubbing back and forth over it (not clicking)
    let rub = { dir: 0, flips: [] };
    function petCheck(e, v, dx) {
        const near = Math.hypot(e.clientX - s.x, e.clientY - s.y) < Math.max(40, botPx() * 0.45);
        if (!near || v < 120 || v > 2600 || s.mode !== "perch" || s.stunt || (s.drag && s.drag.started)) {
            if (!near) rub = { dir: 0, flips: [] };
            return;
        }
        const dir = Math.abs(dx) < 2 ? 0 : Math.sign(dx);
        if (!dir) return;
        const now = performance.now();
        if (rub.dir && dir !== rub.dir) rub.flips.push(now);
        rub.dir = dir;
        rub.flips = rub.flips.filter((t) => now - t < 1500);
        if (rub.flips.length >= 4) {
            rub.flips = [];
            const first = now > s.purrUntil;
            s.purrUntil = now + 2600;
            s.perchUntil = Math.max(s.perchUntil, now + 9000);
            s.lastActive = now;
            mood("in_love", 2600);
            if (first && ready("pet", 5000)) say(line("pet"), { ms: 2000, announce: true });
        }
    }

    // too much poking: it runs off to the far side, away from the cursor,
    // then stays wary for a while and bolts again if the cursor comes after it
    function fleeSpot() {
        if (s.docked || !s.mouse) return null;
        let best = null, far = -1;
        for (let i = 0; i < 8; i++) {
            const p = perchSpot(i % 2);
            const d = Math.hypot(p.x - s.mouse.x, p.y - s.mouse.y);
            if (d > far) { far = d; best = p; }
        }
        return far > 220 ? best : null;
    }
    function runAway(chased) {
        const spot = fleeSpot();
        if (!spot || reduced) return act.dodge(); // nowhere to go (docked, phones)
        const now = performance.now();
        s.fast = true;
        s.chases = chased ? s.chases + 1 : 0;
        s.waryUntil = now + 8000;
        s.pokes = 0;
        s.taps = [];
        knock(0.5);
        mood(chased ? "angry" : "surprised", 1400);
        say(line(chased ? "chase" : "flee"), { ms: 1600, announce: true });
        flyTo(spot, () => {
            perch(performance.now());
            mood("confused", 1500); // looks back at you, unsure
        });
    }
    act.flee = () => runAway(false);

    // pokes escalate; every few the order shuffles a little so it stays fresh
    // stunts and moods take turns: playful, then hurt, then annoyed, then gone
    const SCRIPT = [null, "flinch", "bounce", "sulk", "flip", "boop", "tumble", "flee", "fakeSleep", "zoomies", "dizzy", "hr"];
    const SHUFFLE = ["flinch", "dodge", "giggle", "spin", "bounce", "flip", "shake"];
    function poke() {
        const now = performance.now();
        s.lastActive = now;
        if (now - (s.skipPoke || 0) < 400) return;
        if (s.mode === "fly" && now < s.waryUntil) return; // already running, too fast to poke
        // being played with: stay put instead of wandering off mid-game
        if (s.mode === "perch") s.perchUntil = Math.max(s.perchUntil, now + 9000);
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

        // poked mid-stunt: the trick is cut short (smoothly) and the next
        // reaction plays, so every poke counts and the moods keep escalating
        if (s.stunt) endStunt();

        s.pokes = now - s.lastPoke < 5000 ? s.pokes + 1 : 1;
        s.lastPoke = now;

        if (s.pokes === 1) {
            knock(0.6);
            // the first click opens the tour menu, even if a hover line ("oh hi.")
            // is showing; only a menu that's already open gets a flinch instead
            if (!menuEl.children.length) {
                mood("happy", 1600);
                return say("hey! I'm tok. I live here. want a tour?", { menu: menuItems(), announce: true });
            }
            return act.flinch();
        }
        let move = SCRIPT[Math.min(s.pokes, SCRIPT.length - 1)];
        // a little unpredictability in the middle of the script
        if (s.pokes >= 2 && s.pokes <= 5 && move !== "sulk" && Math.random() < 0.25) move = pick(SHUFFLE);
        act[move]();
    }
    function wakeNap() {
        s.napping = false;
        knock(0.8);
        mood("surprised", 1200);
        say(line("nap"), { ms: 2200 });
    }

    hit.addEventListener("click", poke);

    // ---------- grab and throw ----------
    // press and drag it to carry it around; let go with some speed and it
    // gets thrown: gravity, bounces off the screen edges, a roll, a landing,
    // a shake, and it flies back. A gentle let-go just leaves it there.
    hit.addEventListener("pointerdown", (e) => {
        if (reduced || s.mode === "sleep" || (e.pointerType === "mouse" && e.button !== 0)) return;
        // a finger needs a longer move to pick it up, so rubbing it still pets it
        s.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, started: false, pts: [], min: e.pointerType === "mouse" ? 10 : 34 };
        try { hit.setPointerCapture(e.pointerId); } catch { /* old browsers */ }
    });
    // the drag follows the pointer anywhere on the page: pointer capture alone
    // can be lost, and then the release never arrived and it stayed held
    window.addEventListener("pointermove", (e) => {
        const d = s.drag;
        if (!d || e.pointerId !== d.id) return;
        const now = performance.now();
        d.x = e.clientX;
        d.y = e.clientY;
        // every move the browser recorded, with its own time: on a slow frame
        // several moves arrive as one event, and the throw speed needs them all
        const moves = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
        for (const m of moves.length ? moves : [e]) d.pts.push([m.timeStamp, m.clientX, m.clientY]);
        while (d.pts.length > 2 && e.timeStamp - d.pts[0][0] > 120) d.pts.shift();
        if (!d.started && Math.hypot(d.x - d.x0, d.y - d.y0) > d.min) {
            d.started = true;
            if (s.stunt) endStunt();
            s.mode = "held";
            s.goal = s.path = s.arrive = null;
            s.napping = false;
            s.fakeSleepUntil = 0;
            d.offX = s.x - d.x0; // keep the spot you grabbed under the pointer
            d.offY = s.y - d.y0;
            s.lastActive = now;
            mood("surprised", 1500);
            say(line("grabbed"), { ms: 1800, announce: true });
        }
        if (d.started && !d.wheee && d.pts.length > 1) {
            const a = d.pts[0], b = d.pts[d.pts.length - 1];
            if (b[0] > a[0] && Math.hypot(b[1] - a[1], b[2] - a[2]) / ((b[0] - a[0]) / 1000) > 1800) {
                d.wheee = true;
                mood("excited", 1500);
                say(line("swung"), { ms: 1400 });
            }
        }
    });
    function release(e) {
        const d = s.drag;
        if (!d || e.pointerId !== d.id) return;
        s.drag = null;
        if (!d.started) return; // a plain click: poke() handles it
        const now = e.timeStamp; // the same clock as the recorded moves
        s.skipPoke = performance.now(); // the click that ends a drag is not a poke
        // throw speed from the moves in the last ~100ms before letting go; no
        // recent move (held still, then let go) means no speed
        const last = d.pts[d.pts.length - 1];
        let vx = 0, vy = 0;
        if (last && now - last[0] < 150) {
            let pts = d.pts.filter((q) => last[0] - q[0] <= 100);
            if (pts.length < 2) pts = d.pts.slice(-2); // slow screens send fewer moves
            const a = pts[0], span = (last[0] - a[0]) / 1000;
            if (span > 0.008 && span < 0.3) {
                vx = (last[1] - a[1]) / span;
                vy = (last[2] - a[2]) / span;
            }
        }
        const sp = Math.hypot(vx, vy);
        if (sp > 2600) { vx *= 2600 / sp; vy *= 2600 / sp; }
        if (e.type === "pointercancel" || sp < 350) {
            // set down gently: it just hovers where you left it
            s.mode = "perch";
            s.vx = s.vy = 0;
            s.perchUntil = performance.now() + 2500;
            if (s.docked) flyTo(dockSpot(), () => perch(performance.now()));
            mood("happy", 1400);
            say(line("putDown"), { ms: 1600, announce: true });
            return;
        }
        s.mode = "thrown";
        s.vx = vx;
        s.vy = vy;
        s.thrownAt = performance.now();
        mood("surprised", 2000);
        say(line("thrown"), { ms: 1400, announce: true });
    }
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    function throwFrame(now, dt) {
        s.busyUntil = Math.max(s.busyUntil, now + 1500); // nothing else moves it meanwhile
        if (s.mode === "held") {
            const d = s.drag;
            if (!d) { s.mode = "perch"; return; }
            const tx = d.x + d.offX, ty = d.y + d.offY;
            const k = Math.min(1, dt * 30);
            const nx = s.x + (tx - s.x) * k, ny = s.y + (ty - s.y) * k;
            if (dt > 0) {
                s.vx += ((nx - s.x) / dt - s.vx) * 0.5;
                s.vy += ((ny - s.y) / dt - s.vy) * 0.5;
            }
            s.x = nx;
            s.y = ny;
            return;
        }
        // thrown: gravity, a little air drag, bounces off the screen edges
        const m = botPx() * 0.32;
        const header = document.querySelector(".header");
        const top = (header ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + m * 0.6;
        const floor = H() - m;
        s.vy += 2400 * dt;
        s.vx *= Math.pow(0.55, dt);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.throwRoll -= (s.vx * dt) / Math.max(30, m); // it rolls the way it travels
        const bump = (v) => {
            const p = Math.min(10, Math.abs(v) * 0.008);
            pose.squash.v += p;
            body.kick(p / 12);
        };
        if (s.x < m) { s.x = m; if (s.vx < 0) { bump(s.vx); s.vx *= -0.6; } }
        if (s.x > W() - m) { s.x = W() - m; if (s.vx > 0) { bump(s.vx); s.vx *= -0.6; } }
        if (s.y < top) { s.y = top; if (s.vy < 0) { bump(s.vy); s.vy *= -0.4; } }
        if (s.y > floor) { s.y = floor; if (s.vy > 0) { bump(s.vy); s.vy *= -0.45; s.vx *= 0.75; } }
        const resting = s.y >= floor - 1 && Math.abs(s.vy) < 140 && Math.abs(s.vx) < 90;
        if (resting || now - s.thrownAt > 4500) {
            s.mode = "perch";
            s.vx = s.vy = 0;
            s.perchUntil = now + 6000;
            mood("dizzy", 1300);
            say(line("thrownLand"), { ms: 2000, announce: true });
            startStunt("getup", { then: () => startStunt("shake", { then: () => flyTo(s.docked ? dockSpot() : perchSpot(), () => perch(performance.now())) }) });
        }
    }

    // ---------- easter eggs ----------
    // type "tok" anywhere (not in a text field) and it answers with its menu;
    // the Konami code gets a show
    let typed = "", keyTrail = [];
    document.addEventListener("keydown", (e) => {
        const tg = e.target;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName))) return;
        keyTrail = [...keyTrail, e.key.length === 1 ? e.key.toLowerCase() : e.key].slice(-10);
        if (keyTrail.join(",") === KONAMI) {
            keyTrail = [];
            if (s.mode === "sleep") wake();
            mood("excited", 2600);
            say(line("konami"), { ms: 2600, announce: true });
            if (canStunt()) startStunt("zoomies", { then: () => { startStunt("flip", { side: 1 }); mood("in_love", 2400); } });
            return;
        }
        typed = (typed + (e.key.length === 1 ? e.key.toLowerCase() : " ")).slice(-3);
        if (typed === "tok") {
            typed = "";
            if (s.mode === "sleep") return wake();
            s.lastActive = performance.now();
            mood("happy", 1800);
            say(line("called"), { menu: menuItems(), announce: true });
            if (canStunt()) startStunt("bounce");
        }
    });
    // clicking like crazy around it (it hops, so not every click lands on
    // it): it has had enough and runs
    window.addEventListener("pointerdown", (e) => {
        if (Math.hypot(e.clientX - s.px, e.clientY - s.py) > botPx() * 0.5) return;
        const now = performance.now();
        s.taps = s.taps.filter((t) => now - t < 2000);
        s.taps.push(now);
        if (s.taps.length >= 5 && s.mode === "perch" && now > s.ignoreUntil) {
            // the click that tipped it over shouldn't also poke it
            s.skipPoke = now;
            runAway(false);
        }
    }, { passive: true });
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
        // the cursor shows up again after a while: look, look away, look again
        if (now - s.lastMove > 4000 && s.mode === "perch" && !s.stunt && !bubble.classList.contains("is-open") && ready("dtake", 15000)) {
            s.dtake = now;
            s.dtakeHit = false;
        }
        if (lastPt && now - lastPt.t > 0) petCheck(e, Math.hypot(e.clientX - lastPt.x, e.clientY - lastPt.y) / ((now - lastPt.t) / 1000), e.clientX - lastPt.x);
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
        if (go === "beeps") {
            s.beeps = !s.beeps;
            store.set("tok-beeps", s.beeps ? "1" : null);
            mood(s.beeps ? "excited" : "happy", 1400);
            return say(s.beeps ? "beep boop. sounds on." : "ok. silent mode.", { ms: 1800, announce: true });
        }
        if (go.startsWith("home:")) {
            store.sset("tok-goto", go.slice(5));
            window.location.href = "/";
            return;
        }
        guideTo(go);
    });
    document.addEventListener("pointerover", (e) => {
        if (e.target.closest && e.target.closest("a, button, .bp-cell, .bp-row, .project")) s.leanUntil = performance.now() + 900;
    }, { passive: true });
    window.addEventListener("pointermove", (e) => {
        s.danced = false;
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
    const bub = { x: null, y: null, right: null, level: null }; // the bubble's smoothed spot
    function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.05, (now - s.last) / 1000);
        s.last = now;
        const t = now / 1000;
        let flying = false;

        const carried = s.mode === "held" || s.mode === "thrown";
        if (carried) {
            throwFrame(now, dt);
        } else if (s.mode === "fly" && s.goal) {
            // motion blueprint: take off -> fly a curved, eased arc -> land.
            // Position comes from the path, velocity from the position, so
            // the heading, bank and limb physics all follow one smooth curve.
            const g = typeof s.goal === "function" ? s.goal() : s.goal;
            if (!s.path) {
                const d0 = Math.hypot(g.x - s.x, g.y - s.y);
                const TO = s.takeoff ? (s.fast ? 200 : 340) : 0;
                s.path = {
                    ox: s.x, oy: s.y, sx: s.x, sy: s.y - (s.takeoff ? 30 : 0),
                    side: Math.random() < 0.5 ? -1 : 1, arc: Math.min(170, d0 * 0.24),
                    to: TO, t0: now + TO, dur: clamp(d0 / 470, 0.55, 2.3) * (s.fast ? 520 : 1000), // running away: about twice as fast
                };
                s.fast = false;
            }
            const P = s.path;
            let x, y;
            if (now < P.t0) {
                // take off: a quick crouch, then lift straight up
                const u = 1 - (P.t0 - now) / P.to;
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
                    pose.squash.v += 4;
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
                if (s.waryUntil) {
                    const close = s.mouse && Math.hypot(s.mouse.x - s.x, s.mouse.y - s.y) < 170;
                    if (now > s.waryUntil || s.chases >= 3) {
                        s.waryUntil = 0;
                        s.chases = 0;
                        mood("happy", 1500);
                        if (!bubble.classList.contains("is-open")) say(line("truce"), { ms: 1800 });
                    } else if (close && !s.stunt && ready("chase", 1300)) runAway(true);
                }
                if (!s.docked && now > s.perchUntil && now > s.busyUntil && !bubble.classList.contains("is-open")) {
                    flyTo(perchSpot(), () => perch(performance.now()));
                }
                // nobody around for a while: it dozes off (any movement wakes it)
                if (!s.napping && now - s.lastActive > 90000 && !bubble.classList.contains("is-open")) s.napping = true;
                // left alone a while: a little dance, once (moving the cursor re-arms it)
                if (!s.danced && canStunt() && !s.stunt && now - s.lastActive > 30000 && now > s.busyUntil && !s.napping && !bubble.classList.contains("is-open")) {
                    s.danced = true;
                    mood("happy", 3400);
                    startStunt("dance");
                    if (ready("dance", 60000)) say(line("dance"), { ms: 2200 });
                }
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
        const sf = stuntFrame(now, dt); // a running stunt's extra offsets
        const zooming = flying || sf.fly || s.mode === "thrown"; // flapping like mad when thrown
        const litT = s.hover ? 1 : now < s.swoopUntil || now < s.pointing ? 0.6 : 0;
        s.lit += (litT - s.lit) * Math.min(1, 6 * dt);
        const dozing = s.napping || now < s.fakeSleepUntil;
        const purring = now < s.purrUntil;
        const moodNow = sleeping || dozing ? "sleep" : now < s.moodUntil ? s.mood : s.hover ? "happy" : "";
        el.classList.toggle("is-flying", zooming);
        // the leader-line label reads out its state, like the GPU diagram's callouts
        const tag = sleeping ? "sleeping" : s.napping ? "napping" : now < s.fakeSleepUntil ? "sleeping, apparently"
            : s.mode === "held" ? "picked up" : s.mode === "thrown" ? "airborne"
            : s.stunt ? STUNT_TAG[s.stunt.kind] : now < s.waryUntil ? (flying ? "running away" : "keeping its distance") : purring ? "purring" : now < s.pantUntil ? "panting"
            : now < s.ignoreUntil ? "not talking" : now < s.sulkUntil ? "sulking"
            : flying ? "flying" : moodNow ? moodNow.replace("_", " ") : "idle";
        if (tag !== tagShown) {
            tagShown = tag;
            tagText.textContent = tag;
        }
        el.classList.toggle("is-docked", s.docked);
        const speed = Math.max(clamp(Math.hypot(s.vx, s.vy) / 620, 0, 1), sf.speed);
        const leanT = s.mode === "perch" ? (now < s.leanUntil ? 0.6 : 0) + (s.hover ? 0.3 : 0) : 0;
        s.lean += (leanT - s.lean) * Math.min(1, dt * 5);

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
        } else if (carried) {
            // held: dangles and swings with your hand, close to the screen;
            // thrown: faces where it's going
            const sp = Math.hypot(s.vx, s.vy);
            yawT = s.mode === "thrown" && sp > 40 ? Math.atan2(s.vx, s.vy) : clamp(s.vx / 2000, -0.6, 0.6);
            pitchT = s.mode === "held" ? clamp(s.vy / 2500, -0.4, 0.5) : 0.2;
            depthT = s.mode === "held" ? 0.95 : 0.6;
        } else if (flying) {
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
            if (sf.fly) { pitchT = 0.3 * speed; depthT = 0.55; } // zoomies lean like flight
            if (purring) depthT = Math.max(depthT, 0.85); // leans into the hand
            depthT += s.lean * 0.22; // leaning in toward links and cards you hover
            pitchT += s.lean * 0.08;
        }
        if (sf.yaw != null) yawT = sf.yaw;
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
        const yawS = step(pose.yaw, yawT, dt);
        const yawRate = (yawS - pose.lastYaw) / (dt || 1);
        pose.lastYaw = yawS;
        const yaw = yawS + sf.yawAdd; // a shake wiggles it without banking
        rollT = sleeping ? 0.05 : clamp(-yawRate * 0.12 - s.vx / 4000, -0.45, 0.45);
        if (!flying && moodNow === "confused") rollT += 0.12;
        if (!flying && moodNow === "in_love") rollT += Math.sin(t * 1.6) * 0.1;
        if (purring && s.mouse) rollT += clamp((s.mouse.x - s.x) / 300, -1, 1) * 0.16; // tilts into the rub
        const pitch = step(pose.pitch, pitchT, dt) + sf.pitch;
        // after a throw, the roll unwinds to the nearest whole turn
        if (s.mode !== "thrown" && s.throwRoll) {
            const whole = Math.round(s.throwRoll / (Math.PI * 2)) * Math.PI * 2;
            s.throwRoll += (whole - s.throwRoll) * Math.min(1, dt * 5);
            if (Math.abs(whole - s.throwRoll) < 0.01) s.throwRoll = 0;
        }
        const roll = step(pose.roll, rollT, dt) + trickRoll + sf.roll + s.throwRoll;
        const depth = clamp(step(pose.depth, depthT, dt), -0.2, 1.25);
        const scale = 0.62 + depth * 0.63;
        // squash: stunts set it, landings kick it; a take-off crouches, then stretches
        let squashT = sf.squash;
        if (s.path && now < s.path.t0) squashT += s.path.t0 - now > s.path.to * 0.75 ? 0.2 : -0.12;
        const squash = step(pose.squash, squashT, dt);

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
            if (purring) bob += Math.sin(t * 55) * 0.8; // purr
            if (now < s.pantUntil) bob += Math.sin(t * 17) * 2.5; // out of breath
        }
        bob -= trickHop;
        if (now < s.giggleUntil) bob += Math.sin(t * 42) * 3; // giggling
        bob += step(pose.land, 0, dt); // landing settle
        const px = s.x + swayX + step(pose.offX, 0, dt) + sf.ox;
        const py = s.y + bob + step(pose.offY, 0, dt) + sf.oy;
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
        s.px = px; // where it is drawn, for clicks near it
        s.py = py;

        // gaze: the angle to the cursor, relative to where the body faces
        let gazeX = 0, gazeY = 0;
        const gazeAt = s.idleLook || s.mouse;
        if (gazeAt && !sleeping) {
            const wy = Math.atan2(gazeAt.x - px, 500);
            gazeX = clamp((wy - yaw) / 0.6, -1, 1);
            gazeY = clamp((gazeAt.y - (py - botPx() * 0.3)) / 400, -1, 1);
        }
        // double-take: a glance, a look away, then a snap back with a jolt
        if (s.dtake) {
            const u = now - s.dtake;
            if (u > 200 && u < 560) gazeX = -Math.sign(gazeX || 1) * 0.9;
            else if (u >= 560 && !s.dtakeHit) {
                s.dtakeHit = true;
                body.kick(0.5);
                pose.depth.v += 1.5;
                mood("surprised", 700);
            } else if (u > 1000) s.dtake = 0;
        }
        // stared at a while: shy, it looks away and down, then falls for you
        const hovered = s.hover ? now - s.hoverSince : 0;
        if (hovered > 1400 && hovered < 2400) {
            gazeX = -Math.sign(gazeX || 1) * 0.8;
            gazeY = 0.6;
        }

        // draw only as often as it needs: every frame while it moves or
        // reacts, 30fps while it calmly hovers, 10fps asleep or napping, 4fps with
        // reduced motion. The limbs integrate the real time since the last
        // draw, so their physics stay the same at any rate.
        const busy = zooming || carried || s.stunt || s.dtake || Math.abs(s.lean - leanT) > 0.01 || purring || s.hover || now < s.moodUntil || now < s.pointing || now < s.landingUntil || s.trickAt;
        const every = reduced ? 250 : sleeping || (s.napping && !busy) ? 100 : busy ? 0 : 33;
        if (now - lastRender >= every) {
            const bodyDt = reduced ? 0.016 : Math.min(0.05, (now - (lastRender || now)) / 1000) || dt;
            lastRender = now;
            body.update({
                dt: bodyDt, t, yaw, pitch, roll, scale, squash,
                flying: zooming, sleep: sleeping || dozing, speed,
                ax: prev.ax, ay: prev.ay, gazeX, gazeY,
                pointing: now < s.pointing, grooming: now < s.groomUntil && !zooming,
                mood: moodNow, lit: s.lit, curious: s.hover && !zooming,
                landing: now < s.landingUntil, takeoff: !!(s.path && now < s.path.t0),
                purr: purring, stunt: !!s.stunt,
            });
        }

        // place the canvas, the click target, the shadow
        const S = s.canvas;
        el.style.transform = `translate3d(${(px - S / 2).toFixed(1)}px, ${(py - S / 2).toFixed(1)}px, 0)`;
        const hs = S * 0.34 * scale;
        hit.style.width = hit.style.height = `${hs.toFixed(0)}px`;
        // higher above the page (closer to us) = shadow further down and softer;
        // a stunt's hop leaves the shadow on the ground, smaller
        const lift = clamp(depth, 0, 1.2);
        const hop = Math.max(0, -sf.oy);
        const shrink = 1 / (1 + hop / 160);
        shadow.style.transform = `translate(-50%, ${(S * 0.2 + lift * S * 0.12 - bob + hop).toFixed(1)}px) scale(${((0.7 + lift * 0.6) * shrink).toFixed(3)}, ${((0.7 + lift * 0.3) * shrink).toFixed(3)})`;
        shadow.style.opacity = ((0.75 - lift * 0.35) * (0.5 + shrink * 0.5)).toFixed(3);

        // keep the bubble beside the head, on the roomier side, inside the
        // screen. It follows smoothly and only changes side or level with
        // some margin, so a bob or a hop never makes it jump back and forth.
        if (bubble.classList.contains("is-open")) {
            const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
            const b = botPx();
            const cx = s.x + sf.ox, cy = s.y + sf.oy; // where it is, without the bob
            if (bub.right == null || (bub.right ? cx > W() / 2 + 140 : cx < W() / 2 - 140)) bub.right = cx < W() / 2;
            // never under the fixed header (it sits above the bubble)
            const header = document.querySelector(".header");
            const topMin = (header ? Math.max(0, header.getBoundingClientRect().bottom) : 0) + 8;
            const aboveY = cy - b * 0.55 - bh * 0.3;
            if (bub.level == null) bub.level = aboveY >= topMin ? 0 : cy - bh * 0.5 >= topMin ? 1 : 2;
            else if (bub.level === 0 && aboveY < topMin - 24) bub.level = 1;
            else if (bub.level > 0 && aboveY > topMin + 24) bub.level = 0;
            if (bub.level === 1 && cy - bh * 0.5 < topMin - 24) bub.level = 2;
            else if (bub.level === 2 && cy - bh * 0.5 > topMin + 24) bub.level = 1;
            let bx = bub.right ? cx + b * 0.45 : cx - b * 0.45 - bw;
            let by = bub.level === 0 ? aboveY : bub.level === 1 ? cy - bh * 0.5 : cy + b * 0.5;
            if (s.docked) {
                bx = W() - bw - 12;
                by = s.y - b * 0.7 - bh;
            }
            bx = clamp(bx, 8, W() - bw - 8);
            by = clamp(by, topMin, Math.max(topMin, H() - bh - 8));
            if (bub.x == null) { bub.x = bx; bub.y = by; } // just opened: no slide in from elsewhere
            const f = Math.min(1, dt * 12);
            bub.x += (bx - bub.x) * f;
            bub.y += (by - bub.y) * f;
            // the bubble grows while it types, so keep it on screen every frame
            bub.x = clamp(bub.x, 8, Math.max(8, W() - bw - 8));
            bub.y = clamp(bub.y, topMin, Math.max(topMin, H() - bh - 8));
            bubble.style.transform = `translate3d(${bub.x.toFixed(1)}px, ${bub.y.toFixed(1)}px, 0)`;
        } else bub.x = bub.y = bub.right = bub.level = null;
    }
    requestAnimationFrame(frame);

    return { watchSections };
}

function hasWebGL() {
    try {
        const c = document.createElement("canvas");
        const gl = c.getContext("webgl2") || c.getContext("webgl");
        if (!gl) return false;
        const lose = gl.getExtension("WEBGL_lose_context");
        if (lose) lose.loseContext(); // only a test: give the context back
        return true;
    } catch {
        return false;
    }
}

export default function initTok() {
    if (tok) return tok.watchSections(); // sections change on re-render
    if (loading) return;
    loading = true;
    // three.js loads only once the page is done and the browser is idle
    // without WebGL (graphics acceleration off, a blocked GPU) Tok is drawn
    // flat on a 2D canvas instead, and three.js isn't downloaded at all
    const flat = () => import(/* webpackChunkName: "tok2d" */ "./tok2d");
    const go = () => (hasWebGL() ? import(/* webpackChunkName: "tok3d" */ "./tok3d") : flat())
        .then((m) => {
            tok = create(m.createBody);
            // WebGL looked fine but wouldn't start: use the flat one
            if (!tok && !m.flat) return flat().then((f) => { tok = create(f.createBody); });
            return null;
        })
        .then(() => { if (tok) tok.watchSections(); })
        .catch(() => { /* offline: the site works without Tok */ });
    const idle = (cb) => (window.requestIdleCallback ? window.requestIdleCallback(cb, { timeout: 2500 }) : setTimeout(cb, 1200));
    if (document.readyState === "complete") idle(go);
    else window.addEventListener("load", () => idle(go), { once: true });
}
