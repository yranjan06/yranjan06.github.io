import Footer from "@/components/Footer.js";
import Header from "@/components/Header.js";
import { getLocale } from "@/helpers/localeHandler.js";

export default async (content, path) => {
    const locale = await getLocale()
    const pageClasses = ["page", `page--${path.name}`];

    // home used to render a 1024px canvas scaled down on phones; it is now responsive instead

    return /*html*/ `
        ${Header(locale.header, path.name)}
        <div class="${pageClasses.join(" ")}">
            <div class="page__canvas">
                <div class="container content">
                    ${content(locale.pages[path.name], locale)}
                </div>
                ${Footer(locale.footer)}
            </div>
        </div>
    `;
};
