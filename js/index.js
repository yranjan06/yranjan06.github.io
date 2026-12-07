/******/ (() => { // webpackBootstrap
/******/ 	var __webpack_modules__ = ({

/***/ 289
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

"use strict";

// EXPORTS
__webpack_require__.d(__webpack_exports__, {
  A: () => (/* binding */ consts_media)
});

;// ./src/app/consts/websites.js
/* harmony default export */ const websites = ({
    discord: "discord.com/users/",
    github: "github.com/",
    devTo: "dev.to/",
    email: "mailto:",
    X: "x.com/"  
});
;// ./src/app/proxies/media.js



/* harmony default export */ const media = ({
    get(target, name) {
        if (name === "emailRaw") 
            return target.email
        
        if (name === "discord") return `https://${websites.discord}${target.discord.id}`
        if (name === "discordTag") return target.discord.tag

        return `${name === "email" ? "" : "https://"}${websites[name] ?? ""}${target[name]}`
    }
});
;// ./src/app/consts/media.js


const media_media = {
    discord: {
        id: "tty_8181",
        tag: "ranjan.code.",
    },
    stackOverflow: {
        id: "197582",
        name: "ranjan",
    },
    github: "yranjan06",
    X: "i_mranjan", // TODO VERIFY: CLAUDE.md lists x.com/imranjan
    
    email: "ranjanydv.code@gmail.com"

}

/* harmony default export */ const consts_media = (new Proxy(media_media, media));



/***/ },

/***/ 669
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

"use strict";
// ESM COMPAT FLAG
__webpack_require__.r(__webpack_exports__);

// EXPORTS
__webpack_require__.d(__webpack_exports__, {
  "default": () => (/* binding */ Layout)
});

// EXTERNAL MODULE: ./src/app/consts/media.js + 2 modules
var media = __webpack_require__(289);
;// ./src/app/components/Footer.js


// Blueprint footer: closes the page frame with a hatched band, then two cells
// (who / elsewhere) and a bottom bar. Pages are not repeated here because the
// navbar already lists them. Opaque, so the page's dot grid stops above it.
const icon = (d) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const SOCIALS = [
    { label: "GitHub", href: media/* default */.A.github, img: "github" },
    { label: "X", href: media/* default */.A.X, img: "X" },
    { label: "Discord", href: media/* default */.A.discord, img: "discord" },
    { label: "YouTube", href: "https://www.youtube.com/@Port_8181", svg: icon(`<rect x="3" y="6" width="18" height="12" rx="3"/><path d="m10.5 9.5 4 2.5-4 2.5z"/>`) },
    { label: "Medium", href: "https://medium.com/@ranjanydv.code", svg: icon(`<circle cx="7.5" cy="12" r="4.5"/><ellipse cx="16" cy="12" rx="2" ry="4.5"/><path d="M21 8v8"/>`) },
];

/* harmony default export */ const Footer = ((t) => {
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
                        <a class="bp-foot__mail" href="mailto:${media/* default */.A.emailRaw}">${media/* default */.A.emailRaw}</a>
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
});

// EXTERNAL MODULE: ./src/app/consts/routes.js
var routes = __webpack_require__(739);
;// ./src/app/components/MediaIcon.js


/* harmony default export */ const MediaIcon = (({ name }) => {
    return /*html*/ `
        <a href="${media/* default */.A[name]}" class="media">
            <img src="/images/icons/${name}.svg" alt="${name}" class="media__icon"/>
        </a>`;
});

;// ./src/app/components/Header.js



const paths = ["/", "/projects", "/about-me", "/blog"]

/* harmony default export */ const Header = ((t, pathName = "") => {
    const headerClasses = ["header"];
    if (pathName) headerClasses.push(`header--${pathName}`);

    return /*html*/ `
        <header class="${headerClasses.join(" ")}">
            <input class="hamburger" type="checkbox" aria-label="Menu" />

            <div class="media-header">
                <span class="media-header__line"></span>
                <div class="media-header__links">
                    ${["discord", "github", "email"]
                        .map((name) => MediaIcon({ name }))
                        .join("")}
                </div>
            </div>


            <div class="container">

                <div class="header__inner">
                    <a class="logo" href="/">
                        <img class="logo__img" src="/images/logo.svg" alt="Ranjan logo">
                        <span class="logo__name">Ranjan</span>
                    </a>
                    <div class="header__links">
                        ${paths
                            .map(
                                (path) => /*html*/ `
                                <a href="${path}" class="header__link ${
                                    window.location.pathname === path
                                        ? "header__link_active"
                                        : ""
                                }">${t[routes/* default */.A[path].name]}</a>
                            `
                            )
                            .join("")}
                    </div>
                    <div class="dropdown">
                        <span class="dropdown__label">en</span>

                        <div class="dropdown__list">
                            <div class="dropdown__option">de</div>
                            <div class="dropdown__option">𑂦𑂷𑂔</div>
                        </div>
                    </div>

                </div>
            </div>
            

        </header>
    `;
});

// EXTERNAL MODULE: ./src/app/helpers/localeHandler.js
var localeHandler = __webpack_require__(788);
;// ./src/app/views/Layout.js




/* harmony default export */ const Layout = (async (content, path) => {
    const locale = await (0,localeHandler/* getLocale */.J)()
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
});


/***/ },

/***/ 739
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

"use strict";
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   A: () => (__WEBPACK_DEFAULT_EXPORT__)
/* harmony export */ });
/**
 * @type {import("../../types/Routes").Routes}
 */
/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ = ({
    "/": {
        name: "home",
        element: "Home",
    },
    "/projects": {
        name: "projects",
        element: "Projects",
    },
    "/about-me": {
        name: "about",
        element: "About",
    },
    "/blog": {
        name: "blog",
        element: "Blog",
    },
    "/categories": {
        name: "categories",
        element: "Categories",
    },
    "/tags": {
        name: "tags",
        element: "Tags",
    },
    "/discussions": {
        name: "discussions",
        element: "Discussions",
    },
    "/404": {
        name: "404",
        element: "PageNotFound",
    },

    // "/contacts": {
    //     name: "contacts",
    //     element: "Contacts",
    // },
});

/***/ },

/***/ 788
(__unused_webpack_module, __webpack_exports__, __webpack_require__) {

"use strict";
/* harmony export */ __webpack_require__.d(__webpack_exports__, {
/* harmony export */   A: () => (__WEBPACK_DEFAULT_EXPORT__),
/* harmony export */   J: () => (/* binding */ getLocale)
/* harmony export */ });
const defaultLocale = "en"


function setLocaleHander() {
    const options = document.querySelectorAll(".dropdown__option");
    const label = document.querySelector(".dropdown__label");

    options.forEach((option) => {
        if (option.innerHTML === localStorage.locale) 
            [label.innerHTML, option.innerHTML] = [localStorage.locale, label.innerHTML]

        option.addEventListener("click", () => {
            localStorage.locale = option.innerHTML;

            window.location.reload();
        });
    });
}

async function getLocale() {
    let locale = localStorage.locale ?? defaultLocale
    
    // Map Bhojpuri script to file name
    if (locale === "𑂦𑂷𑂔") {
        locale = "bh"
    }

    return fetch(`/locales/${locale}.json`).then(res => res.json())
}

/* harmony default export */ const __WEBPACK_DEFAULT_EXPORT__ = (setLocaleHander);



/***/ },

/***/ 887
(module, __unused_webpack_exports, __webpack_require__) {

var map = {
	"./About": [
		133,
		76,
		133
	],
	"./About.js": [
		133,
		76,
		133
	],
	"./Blog": [
		733,
		76,
		733
	],
	"./Blog.js": [
		733,
		76,
		733
	],
	"./Categories": [
		197,
		76,
		197
	],
	"./Categories.js": [
		197,
		76,
		197
	],
	"./Contacts": [
		960,
		76,
		960
	],
	"./Contacts.js": [
		960,
		76,
		960
	],
	"./Discussions": [
		441,
		76,
		441
	],
	"./Discussions.js": [
		441,
		76,
		441
	],
	"./Home": [
		942,
		76,
		942
	],
	"./Home.js": [
		942,
		76,
		942
	],
	"./Layout": [
		669
	],
	"./Layout.js": [
		669
	],
	"./PageNotFound": [
		573,
		573
	],
	"./PageNotFound.js": [
		573,
		573
	],
	"./Projects": [
		847,
		76,
		847
	],
	"./Projects.js": [
		847,
		76,
		847
	],
	"./Tags": [
		840,
		76,
		840
	],
	"./Tags.js": [
		840,
		76,
		840
	]
};
function webpackAsyncContext(req) {
	if(!__webpack_require__.o(map, req)) {
		return Promise.resolve().then(() => {
			var e = new Error("Cannot find module '" + req + "'");
			e.code = 'MODULE_NOT_FOUND';
			throw e;
		});
	}

	var ids = map[req], id = ids[0];
	return Promise.all(ids.slice(1).map(__webpack_require__.e)).then(() => {
		return __webpack_require__(id);
	});
}
webpackAsyncContext.keys = () => (Object.keys(map));
webpackAsyncContext.id = 887;
module.exports = webpackAsyncContext;

/***/ }

/******/ 	});
/************************************************************************/
/******/ 	// The module cache
/******/ 	var __webpack_module_cache__ = {};
/******/ 	
/******/ 	// The require function
/******/ 	function __webpack_require__(moduleId) {
/******/ 		// Check if module is in cache
/******/ 		var cachedModule = __webpack_module_cache__[moduleId];
/******/ 		if (cachedModule !== undefined) {
/******/ 			return cachedModule.exports;
/******/ 		}
/******/ 		// Create a new module (and put it into the cache)
/******/ 		var module = __webpack_module_cache__[moduleId] = {
/******/ 			// no module.id needed
/******/ 			// no module.loaded needed
/******/ 			exports: {}
/******/ 		};
/******/ 	
/******/ 		// Execute the module function
/******/ 		__webpack_modules__[moduleId](module, module.exports, __webpack_require__);
/******/ 	
/******/ 		// Return the exports of the module
/******/ 		return module.exports;
/******/ 	}
/******/ 	
/******/ 	// expose the modules object (__webpack_modules__)
/******/ 	__webpack_require__.m = __webpack_modules__;
/******/ 	
/************************************************************************/
/******/ 	/* webpack/runtime/define property getters */
/******/ 	(() => {
/******/ 		// define getter functions for harmony exports
/******/ 		__webpack_require__.d = (exports, definition) => {
/******/ 			for(var key in definition) {
/******/ 				if(__webpack_require__.o(definition, key) && !__webpack_require__.o(exports, key)) {
/******/ 					Object.defineProperty(exports, key, { enumerable: true, get: definition[key] });
/******/ 				}
/******/ 			}
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/ensure chunk */
/******/ 	(() => {
/******/ 		__webpack_require__.f = {};
/******/ 		// This file contains only the entry chunk.
/******/ 		// The chunk loading function for additional chunks
/******/ 		__webpack_require__.e = (chunkId) => {
/******/ 			return Promise.all(Object.keys(__webpack_require__.f).reduce((promises, key) => {
/******/ 				__webpack_require__.f[key](chunkId, promises);
/******/ 				return promises;
/******/ 			}, []));
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/get javascript chunk filename */
/******/ 	(() => {
/******/ 		// This function allow to reference async chunks
/******/ 		__webpack_require__.u = (chunkId) => {
/******/ 			// return url for filenames based on template
/******/ 			return "js/" + {"76":"2e8bb07888552dc406a7","133":"01ac7589001c9b1bdc78","197":"828cbb4b33ff2da22655","441":"5a5b9e33b411d706f67e","573":"b1ec3c0c28bdeb38dbfc","733":"42040a6308ca000f1d10","840":"63a72ac0d64307ddfddd","847":"cd34c5166fa22afff3ea","942":"b5222479148501d0f4c6","960":"976371b8f53b43fec44c"}[chunkId] + ".js";
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/get mini-css chunk filename */
/******/ 	(() => {
/******/ 		// This function allow to reference async chunks
/******/ 		__webpack_require__.miniCssF = (chunkId) => {
/******/ 			// return url for filenames not based on template
/******/ 			if (chunkId === 133) return "css/133.css";
/******/ 			if (chunkId === 733) return "css/733.css";
/******/ 			if (chunkId === 197) return "css/197.css";
/******/ 			if (chunkId === 441) return "css/441.css";
/******/ 			if (chunkId === 942) return "css/942.css";
/******/ 			if (chunkId === 847) return "css/847.css";
/******/ 			if (chunkId === 840) return "css/840.css";
/******/ 			// return url for filenames based on template
/******/ 			return undefined;
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/global */
/******/ 	(() => {
/******/ 		__webpack_require__.g = (function() {
/******/ 			if (typeof globalThis === 'object') return globalThis;
/******/ 			try {
/******/ 				return this || new Function('return this')();
/******/ 			} catch (e) {
/******/ 				if (typeof window === 'object') return window;
/******/ 			}
/******/ 		})();
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/hasOwnProperty shorthand */
/******/ 	(() => {
/******/ 		__webpack_require__.o = (obj, prop) => (Object.prototype.hasOwnProperty.call(obj, prop))
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/load script */
/******/ 	(() => {
/******/ 		var inProgress = {};
/******/ 		var dataWebpackPrefix = "portfolio:";
/******/ 		// loadScript function to load a script via script tag
/******/ 		__webpack_require__.l = (url, done, key, chunkId) => {
/******/ 			if(inProgress[url]) { inProgress[url].push(done); return; }
/******/ 			var script, needAttach;
/******/ 			if(key !== undefined) {
/******/ 				var scripts = document.getElementsByTagName("script");
/******/ 				for(var i = 0; i < scripts.length; i++) {
/******/ 					var s = scripts[i];
/******/ 					if(s.getAttribute("src") == url || s.getAttribute("data-webpack") == dataWebpackPrefix + key) { script = s; break; }
/******/ 				}
/******/ 			}
/******/ 			if(!script) {
/******/ 				needAttach = true;
/******/ 				script = document.createElement('script');
/******/ 		
/******/ 				script.charset = 'utf-8';
/******/ 				if (__webpack_require__.nc) {
/******/ 					script.setAttribute("nonce", __webpack_require__.nc);
/******/ 				}
/******/ 				script.setAttribute("data-webpack", dataWebpackPrefix + key);
/******/ 		
/******/ 				script.src = url;
/******/ 			}
/******/ 			inProgress[url] = [done];
/******/ 			var onScriptComplete = (prev, event) => {
/******/ 				// avoid mem leaks in IE.
/******/ 				script.onerror = script.onload = null;
/******/ 				clearTimeout(timeout);
/******/ 				var doneFns = inProgress[url];
/******/ 				delete inProgress[url];
/******/ 				script.parentNode && script.parentNode.removeChild(script);
/******/ 				doneFns && doneFns.forEach((fn) => (fn(event)));
/******/ 				if(prev) return prev(event);
/******/ 			}
/******/ 			var timeout = setTimeout(onScriptComplete.bind(null, undefined, { type: 'timeout', target: script }), 120000);
/******/ 			script.onerror = onScriptComplete.bind(null, script.onerror);
/******/ 			script.onload = onScriptComplete.bind(null, script.onload);
/******/ 			needAttach && document.head.appendChild(script);
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/make namespace object */
/******/ 	(() => {
/******/ 		// define __esModule on exports
/******/ 		__webpack_require__.r = (exports) => {
/******/ 			if(typeof Symbol !== 'undefined' && Symbol.toStringTag) {
/******/ 				Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
/******/ 			}
/******/ 			Object.defineProperty(exports, '__esModule', { value: true });
/******/ 		};
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/publicPath */
/******/ 	(() => {
/******/ 		var scriptUrl;
/******/ 		if (__webpack_require__.g.importScripts) scriptUrl = __webpack_require__.g.location + "";
/******/ 		var document = __webpack_require__.g.document;
/******/ 		if (!scriptUrl && document) {
/******/ 			if (document.currentScript && document.currentScript.tagName.toUpperCase() === 'SCRIPT')
/******/ 				scriptUrl = document.currentScript.src;
/******/ 			if (!scriptUrl) {
/******/ 				var scripts = document.getElementsByTagName("script");
/******/ 				if(scripts.length) {
/******/ 					var i = scripts.length - 1;
/******/ 					while (i > -1 && (!scriptUrl || !/^http(s?):/.test(scriptUrl))) scriptUrl = scripts[i--].src;
/******/ 				}
/******/ 			}
/******/ 		}
/******/ 		// When supporting browsers where an automatic publicPath is not supported you must specify an output.publicPath manually via configuration
/******/ 		// or pass an empty string ("") and set the __webpack_public_path__ variable from your code to use your own logic.
/******/ 		if (!scriptUrl) throw new Error("Automatic publicPath is not supported in this browser");
/******/ 		scriptUrl = scriptUrl.replace(/^blob:/, "").replace(/#.*$/, "").replace(/\?.*$/, "").replace(/\/[^\/]+$/, "/");
/******/ 		__webpack_require__.p = scriptUrl + "../";
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/css loading */
/******/ 	(() => {
/******/ 		if (typeof document === "undefined") return;
/******/ 		var createStylesheet = (chunkId, fullhref, oldTag, resolve, reject) => {
/******/ 			var linkTag = document.createElement("link");
/******/ 		
/******/ 			linkTag.rel = "stylesheet";
/******/ 			linkTag.type = "text/css";
/******/ 			if (__webpack_require__.nc) {
/******/ 				linkTag.nonce = __webpack_require__.nc;
/******/ 			}
/******/ 			var onLinkComplete = (event) => {
/******/ 				// avoid mem leaks.
/******/ 				linkTag.onerror = linkTag.onload = null;
/******/ 				if (event.type === 'load') {
/******/ 					resolve();
/******/ 				} else {
/******/ 					var errorType = event && event.type;
/******/ 					var realHref = event && event.target && event.target.href || fullhref;
/******/ 					var err = new Error("Loading CSS chunk " + chunkId + " failed.\n(" + errorType + ": " + realHref + ")");
/******/ 					err.name = "ChunkLoadError";
/******/ 					err.code = "CSS_CHUNK_LOAD_FAILED";
/******/ 					err.type = errorType;
/******/ 					err.request = realHref;
/******/ 					if (linkTag.parentNode) linkTag.parentNode.removeChild(linkTag)
/******/ 					reject(err);
/******/ 				}
/******/ 			}
/******/ 			linkTag.onerror = linkTag.onload = onLinkComplete;
/******/ 			linkTag.href = fullhref;
/******/ 		
/******/ 		
/******/ 			if (oldTag) {
/******/ 				oldTag.parentNode.insertBefore(linkTag, oldTag.nextSibling);
/******/ 			} else {
/******/ 				document.head.appendChild(linkTag);
/******/ 			}
/******/ 			return linkTag;
/******/ 		};
/******/ 		var findStylesheet = (href, fullhref) => {
/******/ 			var existingLinkTags = document.getElementsByTagName("link");
/******/ 			for(var i = 0; i < existingLinkTags.length; i++) {
/******/ 				var tag = existingLinkTags[i];
/******/ 				var dataHref = tag.getAttribute("data-href") || tag.getAttribute("href");
/******/ 				if(tag.rel === "stylesheet" && (dataHref === href || dataHref === fullhref)) return tag;
/******/ 			}
/******/ 			var existingStyleTags = document.getElementsByTagName("style");
/******/ 			for(var i = 0; i < existingStyleTags.length; i++) {
/******/ 				var tag = existingStyleTags[i];
/******/ 				var dataHref = tag.getAttribute("data-href");
/******/ 				if(dataHref === href || dataHref === fullhref) return tag;
/******/ 			}
/******/ 		};
/******/ 		var loadStylesheet = (chunkId) => {
/******/ 			return new Promise((resolve, reject) => {
/******/ 				var href = __webpack_require__.miniCssF(chunkId);
/******/ 				var fullhref = __webpack_require__.p + href;
/******/ 				if(findStylesheet(href, fullhref)) return resolve();
/******/ 				createStylesheet(chunkId, fullhref, null, resolve, reject);
/******/ 			});
/******/ 		}
/******/ 		// object to store loaded CSS chunks
/******/ 		var installedCssChunks = {
/******/ 			57: 0
/******/ 		};
/******/ 		
/******/ 		__webpack_require__.f.miniCss = (chunkId, promises) => {
/******/ 			var cssChunks = {"133":1,"197":1,"441":1,"733":1,"840":1,"847":1,"942":1};
/******/ 			if(installedCssChunks[chunkId]) promises.push(installedCssChunks[chunkId]);
/******/ 			else if(installedCssChunks[chunkId] !== 0 && cssChunks[chunkId]) {
/******/ 				promises.push(installedCssChunks[chunkId] = loadStylesheet(chunkId).then(() => {
/******/ 					installedCssChunks[chunkId] = 0;
/******/ 				}, (e) => {
/******/ 					delete installedCssChunks[chunkId];
/******/ 					throw e;
/******/ 				}));
/******/ 			}
/******/ 		};
/******/ 		
/******/ 		// no hmr
/******/ 		
/******/ 		// no prefetching
/******/ 		
/******/ 		// no preloaded
/******/ 	})();
/******/ 	
/******/ 	/* webpack/runtime/jsonp chunk loading */
/******/ 	(() => {
/******/ 		// no baseURI
/******/ 		
/******/ 		// object to store loaded and loading chunks
/******/ 		// undefined = chunk not loaded, null = chunk preloaded/prefetched
/******/ 		// [resolve, reject, Promise] = chunk loading, 0 = chunk loaded
/******/ 		var installedChunks = {
/******/ 			57: 0
/******/ 		};
/******/ 		
/******/ 		__webpack_require__.f.j = (chunkId, promises) => {
/******/ 				// JSONP chunk loading for javascript
/******/ 				var installedChunkData = __webpack_require__.o(installedChunks, chunkId) ? installedChunks[chunkId] : undefined;
/******/ 				if(installedChunkData !== 0) { // 0 means "already installed".
/******/ 		
/******/ 					// a Promise means "currently loading".
/******/ 					if(installedChunkData) {
/******/ 						promises.push(installedChunkData[2]);
/******/ 					} else {
/******/ 						if(true) { // all chunks have JS
/******/ 							// setup Promise in chunk cache
/******/ 							var promise = new Promise((resolve, reject) => (installedChunkData = installedChunks[chunkId] = [resolve, reject]));
/******/ 							promises.push(installedChunkData[2] = promise);
/******/ 		
/******/ 							// start chunk loading
/******/ 							var url = __webpack_require__.p + __webpack_require__.u(chunkId);
/******/ 							// create error before stack unwound to get useful stacktrace later
/******/ 							var error = new Error();
/******/ 							var loadingEnded = (event) => {
/******/ 								if(__webpack_require__.o(installedChunks, chunkId)) {
/******/ 									installedChunkData = installedChunks[chunkId];
/******/ 									if(installedChunkData !== 0) installedChunks[chunkId] = undefined;
/******/ 									if(installedChunkData) {
/******/ 										var errorType = event && (event.type === 'load' ? 'missing' : event.type);
/******/ 										var realSrc = event && event.target && event.target.src;
/******/ 										error.message = 'Loading chunk ' + chunkId + ' failed.\n(' + errorType + ': ' + realSrc + ')';
/******/ 										error.name = 'ChunkLoadError';
/******/ 										error.type = errorType;
/******/ 										error.request = realSrc;
/******/ 										installedChunkData[1](error);
/******/ 									}
/******/ 								}
/******/ 							};
/******/ 							__webpack_require__.l(url, loadingEnded, "chunk-" + chunkId, chunkId);
/******/ 						}
/******/ 					}
/******/ 				}
/******/ 		};
/******/ 		
/******/ 		// no prefetching
/******/ 		
/******/ 		// no preloaded
/******/ 		
/******/ 		// no HMR
/******/ 		
/******/ 		// no HMR manifest
/******/ 		
/******/ 		// no on chunks loaded
/******/ 		
/******/ 		// install a JSONP callback for chunk loading
/******/ 		var webpackJsonpCallback = (parentChunkLoadingFunction, data) => {
/******/ 			var [chunkIds, moreModules, runtime] = data;
/******/ 			// add "moreModules" to the modules object,
/******/ 			// then flag all "chunkIds" as loaded and fire callback
/******/ 			var moduleId, chunkId, i = 0;
/******/ 			if(chunkIds.some((id) => (installedChunks[id] !== 0))) {
/******/ 				for(moduleId in moreModules) {
/******/ 					if(__webpack_require__.o(moreModules, moduleId)) {
/******/ 						__webpack_require__.m[moduleId] = moreModules[moduleId];
/******/ 					}
/******/ 				}
/******/ 				if(runtime) var result = runtime(__webpack_require__);
/******/ 			}
/******/ 			if(parentChunkLoadingFunction) parentChunkLoadingFunction(data);
/******/ 			for(;i < chunkIds.length; i++) {
/******/ 				chunkId = chunkIds[i];
/******/ 				if(__webpack_require__.o(installedChunks, chunkId) && installedChunks[chunkId]) {
/******/ 					installedChunks[chunkId][0]();
/******/ 				}
/******/ 				installedChunks[chunkId] = 0;
/******/ 			}
/******/ 		
/******/ 		}
/******/ 		
/******/ 		var chunkLoadingGlobal = self["webpackChunkportfolio"] = self["webpackChunkportfolio"] || [];
/******/ 		chunkLoadingGlobal.forEach(webpackJsonpCallback.bind(null, 0));
/******/ 		chunkLoadingGlobal.push = webpackJsonpCallback.bind(null, chunkLoadingGlobal.push.bind(chunkLoadingGlobal));
/******/ 	})();
/******/ 	
/************************************************************************/
var __webpack_exports__ = {};
// This entry needs to be wrapped in an IIFE because it needs to be in strict mode.
(() => {
"use strict";

// EXTERNAL MODULE: ./src/app/views/Layout.js + 3 modules
var Layout = __webpack_require__(669);
// EXTERNAL MODULE: ./src/app/consts/routes.js
var routes = __webpack_require__(739);
;// ./src/app/helpers/startTitleAnimation.js

const steps = "/-\\|";
const FPS = 2
const frameInterval = 1000 / FPS;

let step = 0;
let lastTimestep = 0;

/* harmony default export */ const startTitleAnimation = ((pathName) => {
    window.requestAnimationFrame(animation);

    function animation(timestamp) {
        if (lastTimestep + frameInterval < timestamp) {
            document.title = `${steps[step++]} Rnjn | ${pathName}`;

            step %= steps.length;
            lastTimestep = timestamp;
        }

        window.requestAnimationFrame(animation);
    }
});
// EXTERNAL MODULE: ./src/app/helpers/localeHandler.js
var localeHandler = __webpack_require__(788);
;// ./src/app/helpers/loadCssFile.js
/* harmony default export */ const loadCssFile = ((pathName) => {
    const link = document.createElement("link")
    link.href = `/css/${pathName}.css`;
    link.rel = "stylesheet"
    
    document.head.appendChild(link)
});
;// ./src/app/helpers/replacePath.js

// From https://github.com/rafgraph/spa-github-pages
/* harmony default export */ const replacePath = (async () => {
    const l = window.location;

    if (l.search[1] === "/") {
        let decoded = l.search
            .slice(1)
            .split("&")
            .map((s) => s.replace(/~and~/g, "&"))
            .join("?");

        window.history.replaceState(
            null,
            null,
            l.pathname.slice(0, -1) + decoded + l.hash
        );
    }
});
;// ./src/app/helpers/lazyLoading.js
// Enhanced lazy loading with better skeleton handling and responsive images
const loadImage = (img) => {
    const src = img.dataset.src;
    if (!src) return;
    
    // Create a new image to preload
    const tempImg = new Image();
    
    tempImg.onload = () => {
        // Set source and srcset if available
        img.src = src;
        if (img.dataset.srcset) {
            img.srcset = img.dataset.srcset;
            delete img.dataset.srcset;
        }
        
        // Smooth transition from skeleton to actual image
        setTimeout(() => {
            img.classList.remove('lazy-loading');
            img.classList.add('lazy-loaded');
            delete img.dataset.src;
        }, 50);
    };
    
    tempImg.onerror = () => {
        img.classList.remove('lazy-loading');
        img.classList.add('lazy-error');
    };
    
    // Start loading
    tempImg.src = src;
};

// Reduced rootMargin to only load images when closer to viewport (50px instead of 100px)
const observer = window.IntersectionObserver ? new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            loadImage(entry.target);
            obs.unobserve(entry.target);
        }
    });
}, { rootMargin: '50px' }) : null;

/* harmony default export */ const lazyLoading = ({
    observeAll: () => document.querySelectorAll('img[data-src]').forEach(img => 
        observer ? observer.observe(img) : loadImage(img)
    ),
    refresh: () => document.querySelectorAll('img[data-src]').forEach(img => 
        observer ? observer.observe(img) : loadImage(img)
    )
});
;// ./src/app/helpers/initGiscus.js
/**
 * Initialize Giscus widget after DOM is rendered
 * This is needed because script tags in innerHTML don't execute
 */
function initGiscus() {
    const container = document.querySelector('.giscus-container[data-giscus-config]');

    if (!container) return;

    // Parse config from data attribute
    const config = JSON.parse(container.dataset.giscusConfig);

    // Remove any existing giscus script and widget
    const existingScript = document.querySelector('script[src="https://giscus.app/client.js"]');
    if (existingScript) existingScript.remove();

    const existingWidget = container.querySelector('.giscus-frame');
    if (existingWidget) existingWidget.remove();

    // Create and append the giscus script
    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.setAttribute('data-repo', config.repo);
    script.setAttribute('data-repo-id', config.repoId);
    script.setAttribute('data-category', config.category);
    script.setAttribute('data-category-id', config.categoryId);
    script.setAttribute('data-mapping', 'specific');
    script.setAttribute('data-term', config.term);
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'bottom');
    script.setAttribute('data-theme', config.theme);
    script.setAttribute('data-lang', config.lang);
    script.setAttribute('data-loading', 'lazy');
    script.setAttribute('crossorigin', 'anonymous');
    script.async = true;

    container.appendChild(script);
}

;// ./src/app/helpers/applyDesktopMobileMode.js
const DESKTOP_CANVAS_WIDTH = 1024;
// Keep the compressed desktop-like mode for phones, not tablets like iPad mini.
const MOBILE_BREAKPOINT = 767;

let resizeObserver = null;
let observedCanvas = null;
let resizeHandlerAttached = false;

function clearDesktopMobileMode(page, canvas) {
    document.body.classList.remove("body--desktop-mobile-home");
    page.classList.remove("page--desktop-mobile-active");
    page.style.height = "";
    page.style.overflow = "";

    canvas.style.width = "";
    canvas.style.transform = "";
    canvas.style.transformOrigin = "";
}

function syncDesktopMobileMode() {
    const page = document.querySelector(".page--desktop-mobile");
    const canvas = page?.querySelector(".page__canvas");

    if (!page || !canvas) return;

    if (window.innerWidth > MOBILE_BREAKPOINT) {
        clearDesktopMobileMode(page, canvas);
        return;
    }

    document.body.classList.add("body--desktop-mobile-home");
    page.classList.add("page--desktop-mobile-active");
    canvas.style.width = `${DESKTOP_CANVAS_WIDTH}px`;
    canvas.style.transform = "";
    canvas.style.transformOrigin = "top left";

    const scale = Math.min(page.clientWidth / DESKTOP_CANVAS_WIDTH, 1);
    const height = canvas.scrollHeight * scale;

    page.style.height = `${height}px`;
    page.style.overflow = "hidden";

    canvas.style.transform = `scale(${scale})`;
}

function disconnectObserver() {
    if (!resizeObserver) return;

    resizeObserver.disconnect();
    resizeObserver = null;
    observedCanvas = null;
}

function applyDesktopMobileMode() {
    const page = document.querySelector(".page--desktop-mobile");
    const canvas = page?.querySelector(".page__canvas");

    if (!page || !canvas) {
        document.body.classList.remove("body--desktop-mobile-home");
        disconnectObserver();
        return;
    }

    if (observedCanvas !== canvas) {
        disconnectObserver();

        resizeObserver = new ResizeObserver(syncDesktopMobileMode);
        resizeObserver.observe(canvas);
        observedCanvas = canvas;
    }

    if (!resizeHandlerAttached) {
        window.addEventListener("resize", syncDesktopMobileMode);
        resizeHandlerAttached = true;
    }

    syncDesktopMobileMode();
}

;// ./src/app/helpers/initHero.js
// Live bits of the home hero: content-width label, IST clock, rotating tagline,
// and the logo crop + click press.
let timers = [];
let initHero_observer = null;
let cleanups = [];

function stop() {
    timers.forEach(clearInterval);
    timers = [];
    if (initHero_observer) initHero_observer.disconnect();
    initHero_observer = null;
    cleanups.forEach((fn) => fn());
    cleanups = [];
}

function clockText() {
    const now = new Date();
    const ist = now.toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
    const diff = (330 + now.getTimezoneOffset()) / 60;
    const hours = Math.round(Math.abs(diff) * 10) / 10;
    const rel = diff === 0 ? "same as you" : `${hours}h ${diff > 0 ? "ahead" : "behind"}`;
    return `${ist} IST <span class="bp-hero__muted">// ${rel}</span>`;
}

// Hero logo: crop on phones and press on click. The cursor light itself is
// handled for every 3D drawing by helpers/spotlight.js.
function initLogo(hero) {
    const svg = hero.querySelector(".bp-hero__iso");
    if (!svg) return;

    // phones: crop the wide drawing to just the logo so it fills the width
    const narrow = window.matchMedia("(max-width: 640px)");
    const fit = () => svg.setAttribute("viewBox", narrow.matches ? "270 0 540 330" : "0 0 880 330");
    fit();
    narrow.addEventListener("change", fit);
    cleanups.push(() => narrow.removeEventListener("change", fit));

    // click / tap: press both blocks down for a moment
    const press = () => {
        svg.classList.add("is-pressed");
        setTimeout(() => svg.classList.remove("is-pressed"), 170);
    };
    svg.addEventListener("pointerdown", press);
    cleanups.push(() => svg.removeEventListener("pointerdown", press));
}

function initHero() {
    stop();
    const hero = document.querySelector(".bp-hero");
    if (!hero) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dim = hero.querySelector("[data-dim-width]");
    if (dim) {
        const update = () => { dim.textContent = hero.offsetWidth; };
        update();
        initHero_observer = new ResizeObserver(update);
        initHero_observer.observe(hero);
    }

    const clock = hero.querySelector("[data-clock]");
    if (clock) {
        clock.innerHTML = clockText();
        timers.push(setInterval(() => { clock.innerHTML = clockText(); }, 30000));
    }

    const tagline = hero.querySelector("[data-taglines]");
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

    initLogo(hero);
}

;// ./src/app/helpers/spotlight.js
// Cursor spotlight for every 3D drawing on the page (svg[data-spot]): the hero
// logo, the hero GPU and the gutter diagrams. Each svg has a radial gradient
// (.spot-grad) feeding a mask on a bright copy of the drawing (.spot-lit).
// One pointer listener moves each gradient to the cursor in that svg's own
// coordinates; values are eased per frame and only drawings on screen update.
let state = null;

function initSpotlights() {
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

;// ./src/app/helpers/gutters.js
// Measures the empty space left and right of the content frame and exposes it
// as --gutter-l / --gutter-r (CSS px) on <html>. The gutter diagrams and the
// hero GPU size themselves from these, and html.has-gutters turns them on only
// when there is real room. Re-measured on resize.
const MIN_GUTTER = 150;
let gutters_observer = null;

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

function initGutters() {
    measure();
    if (!gutters_observer) {
        // window resizes, plus layout shifts (fonts, images) that move the frame
        window.addEventListener("resize", schedule, { passive: true });
        gutters_observer = new ResizeObserver(schedule);
        gutters_observer.observe(document.body);
    }
}

;// ./src/app/helpers/expanders.js
// Tap-to-expand on phones: card "details" buttons, "show all" under long lists,
// and skill group headers. One delegated listener, so it survives SPA
// re-renders. The buttons are hidden on desktop, where everything is open.
let bound = false;

function toggle(target, button, labels) {
    const open = target.classList.toggle("is-open");
    button.setAttribute("aria-expanded", String(open));
    if (labels) button.textContent = open ? labels[1] : labels[0];
}

function initExpanders() {
    if (bound) return;
    bound = true;

    document.addEventListener("click", (e) => {
        const skill = e.target.closest(".bp-skills__name");
        if (skill) {
            toggle(skill.closest(".bp-skills__row"), skill);
            return;
        }

        const btn = e.target.closest(".bp-more");
        if (!btn) return;

        if (btn.classList.contains("bp-more--list")) {
            toggle(btn.previousElementSibling, btn, [btn.dataset.more, btn.dataset.less]);
            return;
        }

        const card = btn.closest(".bp-cell, .bp-job");
        if (card) toggle(card, btn, ["details", "less"]);
    });
}

;// ./src/app/index.js
















const rootId = "root";
async function render() {
    const path = routes/* default */.A[window.location.pathname] ?? routes/* default */.A["/404"];

    loadCssFile(path.name);
    startTitleAnimation(path.name);

    document.getElementById(rootId).innerHTML = await (0,Layout["default"])(
        (await __webpack_require__(887)(`./${path.element}`)).default,
        path
    );

    applyDesktopMobileMode();
    initHero();
    initGutters();
    initSpotlights();
    initExpanders();

    // Reinitialize lazy loading and giscus after content change
    setTimeout(() => {
        lazyLoading.refresh();
        initGiscus();
        applyDesktopMobileMode();
    }, 100);
}

replacePath()
    .then(render)
    .then(localeHandler/* default */.A)
    .then(() => {
        setTimeout(lazyLoading.observeAll, 100);
        window.addEventListener('popstate', () => render().then(() => setTimeout(() => {
            lazyLoading.refresh();
            initGiscus();
        }, 100)));
    });

})();

/******/ })()
;