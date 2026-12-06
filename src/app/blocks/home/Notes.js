import { blogPosts } from "@/consts/blogPosts.js";

const featuredNotes = blogPosts
    .filter((post) => !post.locked && post.slug.startsWith("azure-data-engineers-part-"))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 4);

function formatDate(date) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

export default () => {
    if (!featuredNotes.length) return "";

    return /*html*/ `
        <section class="bp-sec bp-blog" id="blogs">
            <div class="bp-sec__head">
                <h2 class="h2">blogs</h2>
                <span class="bp-sec__meta">(${featuredNotes.length})</span>
                <a class="bp-sec__link" href="/blog">View all ~~></a>
            </div>
            <div class="bp-posts">
                ${featuredNotes
                    .map(
                        (post, i) => /*html*/ `
                            <article class="bp-post">
                                <div class="bp-post__side">
                                    <span class="bp-post__index">${String(i + 1).padStart(2, "0")}</span>
                                    <span class="bp-post__date">${formatDate(post.date)}</span>
                                    <span class="bp-post__time">${post.readTime} min read</span>
                                </div>
                                <div class="bp-post__main">
                                    <h3 class="bp-post__title"><a href="/blog#${post.slug}">${post.title}</a></h3>
                                    <p class="bp-post__excerpt">${post.excerpt}</p>
                                    <div class="bp-post__foot">
                                        <div class="bp-badges">${post.categories.map((c) => `<span class="bp-badge">${c}</span>`).join("")}</div>
                                        <a class="bp-post__read" href="/blog#${post.slug}">read -></a>
                                    </div>
                                </div>
                            </article>
                        `
                    )
                    .join("")}
            </div>
        </section>
    `;
};
