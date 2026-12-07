// Measures the empty space left and right of the content frame and exposes it
// as --gutter-l / --gutter-r (CSS px) on <html>. The gutter diagrams and the
// hero GPU size themselves from these, and html.has-gutters turns them on only
// when there is real room. Re-measured on resize.
const MIN_GUTTER = 150;
let observer = null;

function measure() {
    const root = document.documentElement;
    const content = document.querySelector(".page .content");
    if (!content) return;

    const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
    const rect = content.getBoundingClientRect();
    const cs = getComputedStyle(content);
    const innerLeft = rect.left + parseFloat(cs.paddingLeft) * zoom;
    const innerRight = rect.right - parseFloat(cs.paddingRight) * zoom;

    // keep clear of the fixed side icons on the left
    const icons = document.querySelector(".media-header");
    const iconsRight = icons && getComputedStyle(icons).display !== "none" ? icons.getBoundingClientRect().right : 0;
    const left = (innerLeft - iconsRight - 24) / zoom;
    const right = (document.documentElement.clientWidth - innerRight - 16) / zoom;

    root.style.setProperty("--gutter-l", `${Math.max(0, Math.round(left))}px`);
    root.style.setProperty("--gutter-r", `${Math.max(0, Math.round(right))}px`);
    root.classList.toggle("has-gutters", Math.min(left, right) >= MIN_GUTTER);
    // the hero GPU shares the left gutter with the avatar dimension mark
    root.classList.toggle("has-gpu-room", left >= 260);
}

// a short timer (not requestAnimationFrame) so it also settles in background tabs
let timer = 0;
const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(measure, 60);
};

export default function initGutters() {
    measure();
    if (!observer) {
        // window resizes, plus layout shifts (fonts, images) that move the frame
        window.addEventListener("resize", schedule, { passive: true });
        observer = new ResizeObserver(schedule);
        observer.observe(document.body);
    }
}
