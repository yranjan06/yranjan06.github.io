// Home page sections in the blueprint style. Content lives in consts/portfolio.js.
import Dots from "@/components/Dots";
import { now, inference, projects, hackathons, teaching, experience, skills } from "@/consts/portfolio";

const pad = (n) => String(n).padStart(2, "0");

const head = (title, meta = "", link = null) => /*html*/ `
    <div class="bp-sec__head">
        <h2 class="h2">${title}</h2>
        ${meta ? `<span class="bp-sec__meta">${meta}</span>` : ""}
        ${link ? `<a class="bp-sec__link" href="${link.href}">${link.label} ~~></a>` : ""}
    </div>
`;

const lead = (text) => (text ? `<p class="bp-sec__lead">${text}</p>` : "");

const badges = (list = []) =>
    list.length ? `<div class="bp-badges">${list.map((b) => `<span class="bp-badge">${b}</span>`).join("")}</div>` : "";

const status = (label) => {
    if (!label) return "";
    const kind = label === "live" || label === "live demo" ? "live" : label === "in progress" ? "wip" : "";
    return `<span class="bp-status ${kind ? `bp-status--${kind}` : ""}">${label}</span>`;
};

const links = (list = []) =>
    list.length
        ? `<div class="bp-links">${list.map((l) => `<a href="${l.href}" target="_blank" rel="noopener">${l.label} -></a>`).join("")}</div>`
        : "";

const rows = (list) => /*html*/ `
    <ul class="bp-rows">
        ${list.map((r) => `<li class="bp-row"><span class="bp-row__tag">${r.tag}</span><span class="bp-row__text">${r.text}</span></li>`).join("")}
    </ul>
`;

const cell = (item, i) => /*html*/ `
    <article class="bp-cell ${item.wide ? "bp-cell--wide" : ""}">
        <div class="bp-cell__top">
            <span class="bp-cell__index">${pad(i + 1)}</span>
            ${status(item.status)}
        </div>
        <h3 class="bp-cell__title">${item.title}</h3>
        <p class="bp-cell__text">${item.summary}</p>
        ${item.points ? `<ul class="bp-cell__points">${item.points.map((p) => `<li>${p}</li>`).join("")}</ul>` : ""}
        ${item.hardware ? `<p class="bp-cell__hw">${item.hardware}</p>` : ""}
        ${item.metric ? `<p class="bp-cell__metric"><span>${item.metric.value}</span>${item.metric.label}</p>` : ""}
        <div class="bp-cell__foot">
            ${badges(item.stack)}
            ${links(item.links)}
        </div>
    </article>
`;

export const Now = () => /*html*/ `
    <section class="bp-sec" id="now">
        ${head("now", now.meta)}
        ${rows(now.rows)}
    </section>
`;

export const Inference = () => /*html*/ `
    <section class="bp-sec" id="inference">
        ${head("inference work", `(${inference.items.length})`)}
        ${lead(inference.lead)}
        <div class="bp-cells">${inference.items.map(cell).join("")}</div>
    </section>
`;

export const Work = () => /*html*/ `
    <section class="bp-sec" id="work">
        ${head("projects", `(${projects.items.length})`, { href: "https://github.com/yranjan06", label: "github" })}
        ${lead(projects.lead)}
        <div class="bp-cells">${projects.items.map(cell).join("")}</div>
    </section>
`;

export const Hackathons = () => /*html*/ `
    <section class="bp-sec" id="hackathons">
        ${head("hackathons", `(${hackathons.length})`)}
        <div class="bp-cells bp-cells--compact">
            ${hackathons
                .map(
                    (h, i) => /*html*/ `
                <article class="bp-cell">
                    <div class="bp-cell__top"><span class="bp-cell__index">${pad(i + 1)}</span></div>
                    <h3 class="bp-cell__title">${h.title}</h3>
                    <p class="bp-cell__event">${h.event}</p>
                    <p class="bp-cell__text">${h.text}</p>
                    <div class="bp-cell__foot">${badges(h.stack)}${h.link ? links([{ label: "github", href: h.link }]) : ""}</div>
                </article>`
                )
                .join("")}
        </div>
    </section>
`;

export const Teaching = () => /*html*/ `
    <section class="bp-sec" id="teaching">
        ${head("teaching")}
        ${lead(teaching.lead)}
        ${rows(teaching.rows)}
    </section>
`;

export const Experience = () => /*html*/ `
    <section class="bp-sec" id="experience">
        ${head("experience")}
        <article class="bp-job">
            <div class="bp-job__head">
                <h3 class="bp-job__org">${experience.org}</h3>
                <span class="bp-sec__meta">${experience.meta}</span>
            </div>
            <p class="bp-job__role">${experience.role}</p>
            <p class="bp-job__was">${experience.was}</p>
            <p class="bp-job__text">${experience.text}</p>
            <ul class="bp-job__points">${experience.points.map((p) => `<li>${p}</li>`).join("")}</ul>
            ${badges(experience.stack)}
        </article>
        <h3 class="bp-sec__sub">earlier: data engineering</h3>
        ${rows(experience.earlier)}
    </section>
`;

export const Skills = (t) => /*html*/ `
    <section class="bp-sec skills" id="skills">
        ${head(t.title, `(${skills.length})`)}
        <div class="skills__content">
            <div class="skills__illustrations illustrations" aria-hidden="true">
                <img src="/images/logo-outline.svg" alt="" class="illustrations__logo">
                ${Dots({ width: 4, height: 4 })}
                ${Dots({ width: 6, height: 6 })}
            </div>
            <div class="bp-skills">
                ${skills
                    .map(
                        (g, i) => /*html*/ `
                    <div class="bp-skills__row">
                        <span class="bp-skills__name"><b>${pad(i + 1)}</b>${g.name}</span>
                        ${badges(g.items)}
                    </div>`
                    )
                    .join("")}
            </div>
        </div>
    </section>
`;

export const SkillRows = (title) => /*html*/ `
    <section class="bp-sec" id="skills">
        ${head(title, `(${skills.length})`)}
        <div class="bp-skills bp-skills--full">
            ${skills
                .map(
                    (g, i) => /*html*/ `
                <div class="bp-skills__row">
                    <span class="bp-skills__name"><b>${pad(i + 1)}</b>${g.name}</span>
                    ${badges(g.items)}
                </div>`
                )
                .join("")}
        </div>
    </section>
`;

export const EarlierWork = () => /*html*/ `
    <section class="bp-sec" id="earlier">
        ${head("earlier work")}
        ${lead("Before inference, I built data platforms on Azure. Kept short on purpose.")}
        ${rows(experience.earlier)}
    </section>
`;
