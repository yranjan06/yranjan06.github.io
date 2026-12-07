import media from "@/consts/media";

// Blueprint footer: closes the page frame with a hatched band, then two cells
// (who / elsewhere) and a bottom bar. Pages are not repeated here because the
// navbar already lists them. Opaque, so the page's dot grid stops above it.
const icon = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const SOCIALS = [
    { label: "GitHub", href: media.github, img: "github" },
    { label: "X", href: media.X, img: "X" },
    { label: "Discord", href: media.discord, img: "discord" },
    { label: "YouTube", href: "https://www.youtube.com/@Port_8181", svg: icon(`<rect x="3" y="6" width="18" height="12" rx="3"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>`) },
    { label: "Medium", href: "https://medium.com/@ranjanydv.code", svg: icon(`<circle cx="7.5" cy="12" r="4.5"/><ellipse cx="16" cy="12" rx="2" ry="4.5"/><path d="M21 8v8"/>`) },
];

export default (t) => {
    // "open to … roles · remote or India-based." -> status line + detail line
    const [status, detail] = t.description.split("·").map((s) => s.trim().replace(/\.$/, ""));
    const year = new Date().getFullYear();

    return /*html*/ `
        <footer class="bp-foot">
            <div class="bp-foot__frame">
                <div class="bp-foot__band" aria-hidden="true"><span>end</span></div>

                <div class="bp-foot__grid">
                    <div class="bp-foot__cell bp-foot__me">
                        <a class="bp-foot__logo" href="/">
                            <img src="/images/logo.svg" alt="" width="20" height="20">
                            <span>Ranjan Yadav</span>
                        </a>
                        <p class="bp-foot__status"><span class="bp-foot__dot" aria-hidden="true"></span>${status}</p>
                        ${detail ? `<p class="bp-foot__detail">${detail}</p>` : ""}
                        <a class="bp-foot__mail" href="mailto:${media.emailRaw}">${media.emailRaw}</a>
                    </div>

                    <div class="bp-foot__cell">
                        <p class="bp-foot__label">${t.media}</p>
                        <ul class="bp-foot__list">
                            ${SOCIALS.map((s) => /*html*/ `
                                <li><a href="${s.href}" target="_blank" rel="noopener me">
                                    <span class="bp-foot__icon">${s.img ? `<img src="/images/icons/${s.img}.svg" alt="">` : s.svg}</span>${s.label}
                                </a></li>`).join("")}
                        </ul>
                    </div>
                </div>

                <div class="bp-foot__bar">
                    <span>© ${year} ranjan yadav</span>
                    <span>drawn by hand, served by github pages</span>
                </div>
            </div>
        </footer>
    `;
};
