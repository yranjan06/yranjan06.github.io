// Live bits of the home hero: content-width label, IST clock, rotating tagline.
let timers = [];
let observer = null;

function stop() {
    timers.forEach(clearInterval);
    timers = [];
    if (observer) observer.disconnect();
    observer = null;
}

function clockText() {
    const now = new Date();
    const ist = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
    const diff = (330 + now.getTimezoneOffset()) / 60;
    const hours = Math.round(Math.abs(diff) * 10) / 10;
    const rel = diff === 0 ? "same as you" : `${hours}h ${diff > 0 ? "ahead" : "behind"}`;
    return `${ist} IST <span class="bp-hero__muted">// ${rel}</span>`;
}

export default function initHero() {
    stop();
    const hero = document.querySelector(".bp-hero");
    if (!hero) return;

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
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
}
