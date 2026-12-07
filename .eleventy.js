// Eleventy config: hybrid static site + Git-backed blog (Sveltia CMS).
// Marketing pages are passthrough-copied; blog/feed/sitemap are generated at build time.
const { shouldHideInProduction } = require("./lib/post-visibility");
const { absoluteUrl } = require("./lib/resolve-featured-image");
const { sanitizeTags } = require("./lib/post-tags");

module.exports = function (eleventyConfig) {
  // Docs-only file — not published to _site/
  eleventyConfig.ignores.add("CMS-SETUP.md");

  eleventyConfig.addPassthroughCopy("blog.css");
  eleventyConfig.addPassthroughCopy({ "content/media": "media" });
  eleventyConfig.addPassthroughCopy("admin/");
  eleventyConfig.addPassthroughCopy("images");
  eleventyConfig.addPassthroughCopy("styles.css");
  eleventyConfig.addPassthroughCopy("redesign.css");
  eleventyConfig.addPassthroughCopy("consent.css");
  eleventyConfig.addPassthroughCopy("script.js");
  eleventyConfig.addPassthroughCopy("consent.js");
  eleventyConfig.addPassthroughCopy("consent-config.js");
  eleventyConfig.addPassthroughCopy("testimonials.json");
  eleventyConfig.addPassthroughCopy("index.html");
  eleventyConfig.addPassthroughCopy("404.html");
  // Google Search Console HTML-file verification. Must stay at the site root,
  // unmodified, and be served without any redirect (see vercel.json).
  eleventyConfig.addPassthroughCopy("google7bfcc1dea6108062.html");

  const staticDirs = [
    "about",
    "booking-success",
    "case-studies",
    "compare",
    "cookies",
    "faq",
    "industries",
    "privacy",
    "rfp",
    "sa-team",
    "services",
    "success",
    "terms",
    "why-south-africa",
  ];
  for (const dir of staticDirs) {
    eleventyConfig.addPassthroughCopy(dir);
  }

  eleventyConfig.addFilter("rangeFromOne", (end) => {
    const n = Math.max(1, Math.floor(Number(end)));
    return Array.from({ length: n }, (_, i) => i + 1);
  });

  eleventyConfig.addFilter("blogPageCount", (postCount, pageSize) => {
    const count = Number(postCount);
    const size = Number(pageSize) || 15;
    return Math.max(1, Math.ceil(count / size));
  });

  eleventyConfig.addFilter("atomDate", (value) => {
    if (!value) return new Date(0).toISOString();
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return new Date(0).toISOString();
    return date.toISOString();
  });

  eleventyConfig.addFilter("isoDate", (value) => {
    if (!value) return "";
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toISOString().slice(0, 10);
  });

  eleventyConfig.addFilter("postDate", (value) => {
    if (!value) return "";
    const date = value instanceof Date ? value : new Date(value);
    return date.toLocaleDateString("en-GB", {
      day: "numeric",
      year: "numeric",
      month: "long",
    });
  });

  eleventyConfig.addFilter("readingTime", (content) => {
    if (!content) return "1 min read";
    const words = content.replace(/<[^>]*>/g, "").split(/\s+/).length;
    const minutes = Math.max(1, Math.round(words / 230));
    return `${minutes} min read`;
  });

  eleventyConfig.addFilter("absoluteUrl", (url, siteUrl) => absoluteUrl(url, siteUrl));

  eleventyConfig.addFilter("displayTags", (tags) => sanitizeTags(tags));

  eleventyConfig.addFilter("relatedPosts", (posts, currentUrl, currentTags, limit) => {
    limit = limit || 3;
    const tags = sanitizeTags(currentTags).map((t) => t.toLowerCase());
    const candidates = posts.filter((p) => p.url !== currentUrl);
    if (tags.length === 0) return candidates.slice(0, limit);
    const scored = candidates.map((p) => {
      const pTags = sanitizeTags(p.data.tags).map((t) => t.toLowerCase());
      const overlap = tags.filter((t) => pTags.includes(t)).length;
      return { post: p, score: overlap };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map((s) => s.post);
  });

  eleventyConfig.addCollection("posts", (collectionApi) =>
    collectionApi
      .getFilteredByGlob("content/posts/*.md")
      .filter((post) =>
        !shouldHideInProduction({
          date: post.date,
          draft: post.data?.draft,
        })
      )
      .sort((a, b) => b.date - a.date)
  );

  return {
    dir: {
      input: ".",
      output: "_site",
      includes: "_includes",
    },
    htmlTemplateEngine: false,
    markdownTemplateEngine: "njk",
    templateFormats: ["md", "njk"],
  };
};
