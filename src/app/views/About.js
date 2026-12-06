import Path from "@/components/Path.js";
import About from "@/blocks/about/About.js"
import Facts from "@/blocks/about/Facts.js";
import { SkillRows } from "@/blocks/home/Sections.js";
import decorate from "@/components/Deco.js";

import "styles/pages/about.sass"

const Band = (n) => /*html*/ `
    <div class="bp-band" aria-hidden="true"><span>${String(n).padStart(2, "0")}</span></div>
`;

export default (t) => {
    const sections = decorate([About(t.about), SkillRows(t.skills.title), Facts(t.facts)], 2);
    return /*html*/ `
        ${Path({ description: t.description })}
        ${sections.map((html, i) => `${Band(i + 1)}${html}`).join("")}
    `;
};
