import Hero from "@/blocks/home/Hero.js";
import Notes from "@/blocks/home/Notes.js";
import About from "@/blocks/home/About.js";
import Contacts from "@/blocks/home/Contacts.js";
import { Now, Inference, Work, Hackathons, Teaching, Experience, Skills } from "@/blocks/home/Sections.js";
import decorate from "@/components/Deco.js";

import "styles/pages/home.sass"

// Hatched divider between sections, numbered like a drawing sheet.
const Band = (n) => /*html*/ `
    <div class="bp-band" aria-hidden="true"><span>${String(n).padStart(2, "0")}</span></div>
`;

export default (t, locale) => {
    const sections = [
        Now(),
        Inference(),
        Work(),
        Hackathons(),
        Teaching(),
        Experience(),
        Notes(),
        Skills(t.skills),
        About(t.about),
        Contacts(t.contacts),
    ];

    return /*html*/`
        ${Hero(t.hero)}
        ${decorate(sections, 4).map((html, i) => `${Band(i + 1)}${html}`).join("")}
    `;
};
