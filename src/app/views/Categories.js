import { blogPosts } from "../consts/blogPosts.js";
import "styles/pages/categories.sass";

export default (t) => {
  // built from the real posts, so every link leads to at least one post
  const counts = {};
  blogPosts.forEach((post) => post.categories.forEach((name) => { counts[name] = (counts[name] || 0) + 1; }));
  const sizeFor = (n) => (n >= 4 ? "xlarge" : n === 3 ? "large" : n === 2 ? "medium" : "small");
  const tags = Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([text, n]) => ({ text, size: sizeFor(n), n }));

  const getSizeClass = (size) => {
    const sizeMap = {
      'small': 'tag-small',
      'medium': 'tag-medium',
      'large': 'tag-large',
      'xlarge': 'tag-xlarge',
      'xxlarge': 'tag-xxlarge'
    };
    return sizeMap[size] || 'tag-medium';
  };



  return /*html*/`
    <div class="categories-page">
        <div class="blog-post-nav">
            <a href="/blog" class="blog-post-nav__back">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M19 12H5"/>
                    <path d="M12 19l-7-7 7-7"/>
                </svg>
                Back to all posts
            </a>
        </div>
      <div class="categories-header">
        <h1 class="categories-title">Categories</h1>
        <p class="categories-subtitle">There are currently ${tags.length} categories</p>
      </div>
      
      <div class="tag-cloud">
        ${tags.map(tag => `
          <a
            href="/blog?category=${encodeURIComponent(tag.text)}"
            class="tag-cloud__button tag-underline ${getSizeClass(tag.size)}"
            data-tag="${tag.text}"
          >
            ${tag.text} <sup class="tag-cloud__count">${tag.n}</sup>
          </a>
        `).join('')}
      </div>
    </div>
  `;
};
