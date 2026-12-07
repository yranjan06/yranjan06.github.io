// Cursor spotlight for every 3D drawing on the page (svg[data-spot]): the hero
// logo, the hero GPU and the gutter diagrams. Each svg has a radial gradient
// (.spot-grad) feeding a mask on a bright copy of the drawing (.spot-lit).
// One pointer listener moves each gradient to the cursor in that svg's own
// coordinates; values are eased per frame and only drawings on screen update.
let state = null;

export default function initSpotlights() {
    if (state) state.destroy();
    state = null;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (reduced || !finePointer) return;

    const items = [...document.querySelectorAll("svg[data-spot]")]
        .map((svg) => ({
            svg,
            grad: svg.querySelector(".spot-grad"),
            lit: svg.querySelector(".spot-lit"),
            inView: false,
            t: { x: -9999, y: -9999, a: 0 },
            c: { x: -9999, y: -9999, a: 0 },
        }))
        .filter((it) => it.grad && it.lit);
    if (!items.length) return;

    let raf = 0;

    const frame = () => {
        let busy = false;
        for (const it of items) {
            if (!it.inView) continue;
            const { t, c } = it;
            if (c.x < -9000) { c.x = t.x; c.y = t.y; }
            c.x += (t.x - c.x) * 0.2;
            c.y += (t.y - c.y) * 0.2;
            c.a += (t.a - c.a) * 0.12;
            it.grad.setAttribute("cx", c.x.toFixed(1));
            it.grad.setAttribute("cy", c.y.toFixed(1));
            it.lit.style.setProperty("--spot-a", c.a.toFixed(3));
            if (Math.abs(t.x - c.x) > 0.3 || Math.abs(t.y - c.y) > 0.3 || Math.abs(t.a - c.a) > 0.005) busy = true;
        }
        raf = busy ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const onMove = (e) => {
        for (const it of items) {
            if (!it.inView) continue;
            const ctm = it.svg.getScreenCTM();
            if (!ctm) continue;
            const pt = it.svg.createSVGPoint();
            pt.x = e.clientX;
            pt.y = e.clientY;
            const p = pt.matrixTransform(ctm.inverse());
            const vb = it.svg.viewBox.baseVal;
            const m = Math.max(vb.width, vb.height) * 0.12;
            const near = p.x > vb.x - m && p.x < vb.x + vb.width + m && p.y > vb.y - m && p.y < vb.y + vb.height + m;
            it.t.a = near ? 1 : 0;
            if (near) { it.t.x = p.x; it.t.y = p.y; }
        }
        wake();
    };
    const onLeave = () => { items.forEach((it) => { it.t.a = 0; }); wake(); };

    const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            const it = items.find((i) => i.svg === entry.target);
            if (it) it.inView = entry.isIntersecting;
        }
    }, { rootMargin: "80px" });
    items.forEach((it) => io.observe(it.svg));

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    state = {
        destroy() {
            window.removeEventListener("pointermove", onMove);
            document.removeEventListener("pointerleave", onLeave);
            io.disconnect();
            cancelAnimationFrame(raf);
        },
    };
}
