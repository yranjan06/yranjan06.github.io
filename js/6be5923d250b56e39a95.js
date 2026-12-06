"use strict";
(self["webpackChunkportfolio"] = self["webpackChunkportfolio"] || []).push([[733],{

/***/ 733
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

__webpack_require__.r(__webpack_exports__);
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   "default": () => (__WEBPACK_DEFAULT_EXPORT__)
/* harmony export */ });
/* harmony import */ var _consts_blogPosts_js__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(775);





/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ = ((t) => {
    const categories = (0,_consts_blogPosts_js__WEBPACK_IMPORTED_MODULE_0__/* .getAllCategories */ .QU)();
    const tags = (0,_consts_blogPosts_js__WEBPACK_IMPORTED_MODULE_0__/* .getAllTags */ .r)();

    const params = new URLSearchParams(window.location.search);
    const category = params.get('category');
    const tag = params.get('tag');

    let postsToRender = _consts_blogPosts_js__WEBPACK_IMPORTED_MODULE_0__/* .blogPosts */ .A5;
    if (category) {
        postsToRender = (0,_consts_blogPosts_js__WEBPACK_IMPORTED_MODULE_0__/* .getPostsByCategory */ .bG)(category);
    } else if (tag) {
        postsToRender = (0,_consts_blogPosts_js__WEBPACK_IMPORTED_MODULE_0__/* .getPostsByTag */ .Pf)(tag);
    }

    // Check if we're viewing a specific blog post
    const currentHash = window.location.hash.slice(1); // Remove the # character
    const currentPost = currentHash ? (0,_consts_blogPosts_js__WEBPACK_IMPORTED_MODULE_0__/* .getPostBySlug */ .N7)(currentHash) : null;

    const renderSidebar = () => /*html*/ `
        <aside class="bp-blog-head">
            <div class="bp-blog-head__id">
                <span class="bp-blog-head__logo" aria-hidden="true">
                    <img src="/images/logo.svg" alt="" width="22" height="22">
                </span>
                <div>
                    <h1 class="bp-blog-head__title">Ranjan's Blog</h1>
                    <p class="bp-blog-head__subtitle">For learning more and more, for the way to lose day by day</p>
                </div>
                <div class="bp-blog-head__social">
                    <a class="bp-blog-head__icon" href="https://github.com/yranjan06" aria-label="GitHub"><img src="/images/icons/github.svg" alt=""></a>
                    <!-- TODO VERIFY linkedin url -->
                    <a class="bp-blog-head__icon" href="https://linkedin.com/in/yranjan09" aria-label="LinkedIn"><img src="/images/icons/linkedin.svg" alt=""></a>
                    <a class="bp-blog-head__icon" href="https://medium.com/@ranjanydv.code" aria-label="Medium">M</a>
                </div>
            </div>
            <div class="bp-blog-head__stats">
                <a class="bp-blog-head__stat" href="/blog"><span>${_consts_blogPosts_js__WEBPACK_IMPORTED_MODULE_0__/* .blogPosts */ .A5.length}</span>posts</a>
                <a class="bp-blog-head__stat" href="/categories"><span>${categories.length}</span>categories</a>
                <a class="bp-blog-head__stat" href="/tags"><span>${tags.length}</span>tags</a>
            </div>
        </aside>
        <div class="bp-band" aria-hidden="true"><span>01</span></div>
    `;

    // Function to extract headings for Table of Contents
    const extractHeadings = (content) => {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = content;
        const headings = tempDiv.querySelectorAll('h1, h2, h3, h4, h5, h6');
        return Array.from(headings).map((heading, index) => {
            const id = `heading-${index}`;
            heading.id = id;
            return {
                id,
                text: heading.textContent,
                level: parseInt(heading.tagName.charAt(1))
            };
        });
    };

    const renderFullPost = (post) => {
        const headings = extractHeadings(post.content);
        const contentWithIds = (() => {
            const tempDiv = document.createElement('div');
            tempDiv.innerHTML = post.content;
            const headingElements = tempDiv.querySelectorAll('h1, h2, h3, h4, h5, h6');
            headingElements.forEach((heading, index) => {
                heading.id = `heading-${index}`;
            });
            return tempDiv.innerHTML;
        })();

        return /*html*/ `
        <div class="blog-full-layout">
            <main class="blog-main blog-main--full-post">
                <div class="blog-post-nav">
                    <button onclick="window.location.hash = ''; window.location.reload();" class="blog-post-nav__back">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M19 12H5"/>
                            <path d="M12 19l-7-7 7-7"/>
                        </svg>
                        Back to all posts
                    </button>
                </div>
                <article class="blog-post blog-post--full">
                    <h1 class="blog-post__title">${post.title}</h1>
                    <div class="blog-post__meta">
                        <div class="blog-post__meta-item">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z"/>
                            </svg>
                            <span>Published on ${post.date}</span>
                        </div>
                        <div class="blog-post__meta-divider">|</div>
                        <div class="blog-post__meta-item">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                            </svg>
                            <span>Classified in ${post.categories.map(cat => `<span class="blog-post__category">${cat}</span>`).join(', ')}</span>
                        </div>
                        <div class="blog-post__meta-divider">|</div>
                        <div class="blog-post__meta-item">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                            </svg>
                            <span>${post.readTime} min read</span>
                        </div>
                    </div>
                    <div class="blog-post__content">
                        ${contentWithIds}
                    </div>
                </article>
            </main>
            ${headings.length > 0 ? `
                <aside class="blog-toc">
                    <div class="blog-toc__content">
                        <h3 class="blog-toc__title">Table of Contents</h3>
                        <nav class="blog-toc__nav">
                            ${headings.map(heading => `
                                <a href="#${heading.id}" class="blog-toc__link blog-toc__link--level-${heading.level}" onclick="event.preventDefault(); document.getElementById('${heading.id}')?.scrollIntoView({behavior: 'smooth', block: 'start'});">
                                    ${heading.text}
                                </a>
                            `).join('')}
                        </nav>
                    </div>
                </aside>
            ` : ''}
        </div>
        `;
    };

    const fmtDate = (date) =>
        new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

    const backLink = (href, label) => /*html*/ `
        <a href="${href}" class="bp-blog-back">&lt;- ${label}</a>
    `;

    const renderPostList = () => {
        if (postsToRender.length === 0) {
            return /*html*/ `
                <main class="blog-main bp-blog">
                    <div class="bp-blog-empty">
                        <p>No posts found here yet.</p>
                        ${backLink("/categories", "all categories")}
                    </div>
                </main>
            `;
        }

        const filter = category ? `category: ${category}` : tag ? `tag: ${tag}` : "";

        return /*html*/ `
        <main class="blog-main bp-blog">
            <div class="bp-sec__head">
                <h2 class="h2">posts</h2>
                <span class="bp-sec__meta">(${postsToRender.length})${filter ? ` &middot; ${filter}` : ""}</span>
                ${filter ? `<a class="bp-sec__link" href="/blog">clear filter</a>` : ""}
            </div>
            <div class="bp-posts">
            ${postsToRender.map((post, index) => /*html*/ `
                <article class="bp-post ${post.locked ? "bp-post--locked" : ""}">
                    <div class="bp-post__side">
                        <span class="bp-post__index">${String(index + 1).padStart(2, "0")}</span>
                        <span class="bp-post__date">${fmtDate(post.date)}</span>
                        <span class="bp-post__time">${post.readTime} min read</span>
                    </div>
                    <div class="bp-post__main">
                        <h3 class="bp-post__title">
                            ${post.locked
                                ? `<span>${post.title}</span>`
                                : `<a href="#${post.slug}" onclick="setTimeout(() => window.location.reload(), 100)">${post.title}</a>`}
                        </h3>
                        <p class="bp-post__excerpt">${post.excerpt}</p>
                        <div class="bp-post__foot">
                            <div class="bp-badges">
                                ${post.categories.map(cat => `<a class="bp-badge" href="/blog?category=${encodeURIComponent(cat)}">${cat}</a>`).join("")}
                            </div>
                            ${post.locked
                                ? `<span class="bp-status bp-status--wip">coming soon</span>`
                                : `<a class="bp-post__read" href="#${post.slug}" onclick="setTimeout(() => window.location.reload(), 100)">read -></a>`}
                        </div>
                    </div>
                </article>
            `).join("")}
            </div>
        </main>
    `;
    }

    // Add scroll spy functionality for TOC
    if (currentPost) {
        setTimeout(() => {
            const tocLinks = document.querySelectorAll('.blog-toc__link');
            const headings = document.querySelectorAll('[id^="heading-"]');
            
            if (tocLinks.length > 0 && headings.length > 0) {
                const observerOptions = {
                    rootMargin: '-20% 0px -80% 0px',
                    threshold: 0
                };
                
                const observer = new IntersectionObserver((entries) => {
                    entries.forEach(entry => {
                        const id = entry.target.id;
                        const tocLink = document.querySelector(`a[href="#${id}"]`);
                        
                        if (entry.isIntersecting) {
                            // Remove active class from all links
                            tocLinks.forEach(link => link.classList.remove('active'));
                            // Add active class to current link
                            if (tocLink) tocLink.classList.add('active');
                        }
                    });
                }, observerOptions);
                
                headings.forEach(heading => observer.observe(heading));
            }
        }, 100);
    }

    return /*html*/ `
        <div class="blog-layout ${currentPost ? 'blog-layout--full-screen' : ''}">
            ${currentPost ? '' : renderSidebar()}
            ${currentPost ? renderFullPost(currentPost) : renderPostList()}
        </div>
    `;
});

/***/ }

}]);