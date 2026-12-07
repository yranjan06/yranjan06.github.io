// Live bits of the home hero: content-width label, IST clock, rotating tagline,
// and the logo crop + click press.
let timers = [];
let observer = null;
let cleanups = [];

function stop() {
    timers.forEach(clearInterval);
    timers = [];
    if (observer) observer.disconnect();
    observer = null;
    cleanups.forEach((fn) => fn());
    cleanups = [];
}

function clockText() {
    const now = new Date();
    const ist = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
    const diff = (330 + now.getTimezoneOffset()) / 60;
    const hours = Math.round(Math.abs(diff) * 10) / 10;
    const rel = diff === 0 ? "same as you" : `${hours}h ${diff > 0 ? "ahead" : "behind"}`;
    return `${ist} IST <span class="bp-hero__muted">// ${rel}</span>`;
}

// Hero logo: crop on phones and press on click. The cursor light itself is
// handled for every 3D drawing by helpers/spotlight.js.
function initLogo(hero) {
    const svg = hero.querySelector(".bp-hero__iso");
    if (!svg) return;

    // phones: crop the wide drawing to just the logo so it fills the width
    const narrow = window.matchMedia("(max-width: 640px)");
    const fit = () => svg.setAttribute("viewBox", narrow.matches ? "270 0 540 330" : "0 0 880 330");
    fit();
    narrow.addEventListener("change", fit);
    cleanups.push(() => narrow.removeEventListener("change", fit));

    // click / tap: press both blocks down for a moment
    const press = () => {
        svg.classList.add("is-pressed");
        setTimeout(() => svg.classList.remove("is-pressed"), 170);
    };
    svg.addEventListener("pointerdown", press);
    cleanups.push(() => svg.removeEventListener("pointerdown", press));
}

export default function initHero() {
    stop();
    const hero = document.querySelector(".bp-hero");
    if (!hero) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dim = hero.querySelector("[data-dim-width]");
    if (dim) {
        const update = () => { dim.textContent = hero.offsetWidth; };
        update();
        observer = new ResizeObserver(update);
        observer.observe(hero);
    }

    const clock = hero.querySelector("[data-clock]");
    if (clock) {
        clock.innerHTML = clockText();
        timers.push(setInterval(() => { clock.innerHTML = clockText(); }, 30000));
    }

    const tagline = hero.querySelector("[data-taglines]");
    if (tagline && !reduced) {
        let lines = [];
        try { lines = JSON.parse(tagline.dataset.taglines); } catch { lines = []; }
        if (lines.length > 1) {
            let i = 0;
            timers.push(setInterval(() => {
                tagline.classList.add("is-out");
                setTimeout(() => {
                    i = (i + 1) % lines.length;
                    tagline.textContent = lines[i];
                    tagline.classList.remove("is-out");
                }, 250);
            }, 2600));
        }
    }

    initLogo(hero);
}
