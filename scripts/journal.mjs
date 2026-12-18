import { readFileSync } from "node:fs";

const articles = JSON.parse(
  readFileSync(
    new URL("../public/website/data/journal.json", import.meta.url),
    "utf8",
  ),
);
const id = (slug, n) => `journal-${slug}-${n}`;
const link = (slug, n) => `${id(slug, n)}.html`;
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
const sourceURL = (s) => {
  const url = new URL(s);
  if (url.protocol !== "https:")
    throw new Error("Journal sources must use HTTPS");
  return esc(url.href);
};
const num = (n) => String(n).padStart(2, "0");
const pageMap = new Map();
for (const [index, story] of articles.entries()) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(story.slug) || story.pages.length < 4)
    throw new Error(`Invalid magazine feature: ${story.slug}`);
  // Keep the three original URLs; pages 2 and 3 now point to scroll anchors.
  for (const n of [1, 2, 3]) {
    const key = id(story.slug, n);
    if (pageMap.has(key)) throw new Error(`Duplicate journal page: ${key}`);
    pageMap.set(key, { story, index, n });
  }
}
export const journalPages = [...pageMap.keys()];
export function canonicalJournalPage(key) {
  const entry = pageMap.get(key);
  return entry ? id(entry.story.slug, 1) : key;
}
const sectionId = (n) => `section-${n}`;
const readTime = (story) =>
  Math.max(
    1,
    Math.round(
      story.pages
        .flatMap((page) => page.paragraphs)
        .join(" ")
        .trim()
        .split(/\s+/).length / 220,
    ),
  );

const hero = (story, className = "", lazy = false) =>
  `<img class="${className}" src="assets/journal/${story.slug}.webp" alt="${esc(story.heroAlt)}" width="${story.width}" height="${story.height}" ${lazy ? 'loading="lazy"' : 'fetchpriority="high"'} />`;
const motifs = {
  mx5: '<path d="M39 88h222M58 88l11-17 49-8 33-29 53 2 23 27 30 11 9 14M129 62l26-20h42l17 20"/><circle cx="92" cy="88" r="16"/><circle cx="229" cy="88" r="16"/>',
  sierra:
    '<path d="M39 86h219l-7-20-26-4-21-30h-66L97 60l-43 6zm67-24 36-22h54l16 22m-56-22v22"/><circle cx="91" cy="86" r="16"/><circle cx="224" cy="86" r="16"/>',
  road: '<path d="M33 113l40-63 22 30 42-59 29 38 21-20 73 74M103 113c0-33 98-23 82-42-9-11-64-9-57-23 3-6 18-10 25-15M143 113c0-25 88-22 71-43-10-13-64-10-58-22"/><path d="M41 28h27m-14-13v27"/>',
  steering:
    '<circle cx="75" cy="63" r="31"/><circle cx="75" cy="63" r="9"/><path d="M44 60h22m18 0h22M75 72v22m32-31h29m33 0h23m18 0h31m-61-13 13 13-13 13"/><rect x="136" y="50" width="32" height="26" rx="4"/><rect x="242" y="39" width="17" height="48" rx="4"/>',
  turbo:
    '<circle cx="166" cy="63" r="41"/><circle cx="166" cy="63" r="11"/><path d="M125 63H46m32-17 18 17-18 17m129-17h47m-13-13 13 13-13 13M166 52c-6-14-15-20-23-21m13 26c-20 2-24 16-24 22m35-5c8 17 19 18 28 18m-20-32c15-5 18-20 15-29"/>',
};
const motifKey = (story) =>
  story.diagram ??
  (/sierra|xr8/.test(story.slug)
    ? "sierra"
    : /peak|road|pass/.test(story.slug)
      ? "road"
      : /lexus|steering|steer/.test(story.slug)
        ? "steering"
        : /mazda|mx-5|mx5/.test(story.slug)
          ? "mx5"
          : "turbo");
const diagram = (story) =>
  `<figure class="jr-diagram"><svg viewBox="0 0 300 128" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${motifs[motifKey(story)] ?? motifs.turbo}</svg><figcaption>${esc(story.motif || "Editorial illustration · not to scale")}</figcaption></figure>`;
const note = (story) =>
  esc(story.imageCaption || "Generated editorial illustration");
const facts = (story) =>
  `<aside class="jr-facts" aria-label="In the details"><h2>In the details</h2><dl>${story.facts.map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join("")}</dl></aside>`;
const sources = (story) =>
  `<aside class="jr-sources" aria-label="Further reading"><h2>Further reading</h2><ul>${story.sources.map((s) => `<li><a href="${sourceURL(s.url)}">${esc(s.label)}</a></li>`).join("")}</ul></aside>`;
const bodyCopy = (page) =>
  `<div class="jr-copy">${page.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}</div>`;

export function renderJournalIssue() {
  return `<section class="jr-issue section" id="journal" aria-labelledby="journal-title">
  <div class="container">
  <div class="jr-issue-head">
    <span class="jr-kicker">SUNDAE RUN JOURNAL · ISSUE 01</span>
    <h2 id="journal-title">The Long Way Home</h2>
    <p>Five stories about the cars, roads and ideas that make driving worth the detour.</p>
  </div>
  <div class="jr-grid">${articles
    .map(
      (story, i) => `<article class="jr-card">
    <a href="${link(story.slug, 1)}">
    ${hero(story, "jr-card-art", true)}
    <div class="jr-card-text">
      <span class="jr-kicker">${num(i + 1)} / ${esc(story.category)} <span class="jr-count">${readTime(story)} min read</span></span>
      <h3>${esc(story.title)}</h3><p>${esc(story.deck)}</p>
      <span class="jr-read">Read the feature <span aria-hidden="true">→</span></span>
    </div></a>
  </article>`,
    )
    .join("")}</div></div></section>`;
}

function renderSection(story, section, i) {
  const n = i + 1;
  const sidebar =
    n === 2
      ? `<div class="jr-companion"><figure class="jr-detail">${hero(story, "", true)}<figcaption>Detail · ${note(story)}</figcaption></figure>${facts(story)}</div>`
      : n === 3
        ? `<div class="jr-companion">${diagram(story)}</div>`
        : n === story.pages.length
          ? sources(story)
          : "";
  return `<section class="jr-section${n === 1 ? " jr-first-section" : ""}" id="${sectionId(n)}" aria-labelledby="jr-heading-${n}">
      <div class="jr-section-head">
        <span class="jr-section-no" aria-hidden="true">${num(n)}</span>
        <h2 id="jr-heading-${n}">${esc(section.title)}</h2>
      </div>
      <div class="jr-layout${sidebar ? "" : " jr-single"}">${bodyCopy(section)}${sidebar}</div>
    </section>`;
}

export function renderJournalPage(key) {
  const { story, index, n } = pageMap.get(key);
  const target = `${link(story.slug, 1)}#${sectionId(n)}`;
  const redirect = n > 1;
  const headings = redirect
    ? `<meta http-equiv="refresh" content="0;url=${target}" />
    <meta name="robots" content="noindex,follow" />`
    : "";
  const content = redirect
    ? `<article class="jr-sheet">
        <div class="jr-running-head"><a href="culture.html#journal">THE LONG WAY HOME</a><span>ISSUE 01</span></div>
        <header class="jr-story-head">
          <h1>${esc(story.title)}</h1>
          <p class="jr-deck">This feature is now on one continuous page.</p>
        </header>
        <p><a href="${target}">Continue to ${esc(story.pages[n - 1].title)}</a></p>
      </article>`
    : `<article class="jr-sheet jr-opening">
        <div class="jr-running-head"><a href="culture.html#journal">THE LONG WAY HOME</a><span>ISSUE 01 / FEATURE ${num(index + 1)}</span></div>
        <header class="jr-story-head"><span class="jr-kicker">${esc(story.category)} / ${readTime(story)} min read</span>
          <h1>${esc(story.title)}</h1>
          <p class="jr-deck">${esc(story.deck)}</p>
        </header>
        <figure class="jr-hero">${hero(story)}<figcaption>${note(story)}</figcaption></figure>
        ${story.pages.map((section, i) => renderSection(story, section, i)).join("")}
        <div class="jr-folio"><span>SUNDAE RUN / CULTURE</span><a href="culture.html#journal"><span aria-hidden="true">←</span> Back to Issue 01</a></div>
      </article>`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="theme-color" content="#fcf6ea" />
    <meta name="description" content="${esc(story.deck)}" />
    ${headings}
    <title>${esc(story.title)} | Sundae Run Culture</title>
    <link rel="icon" href="assets/logo-shirt.webp" type="image/webp" />
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <div class="topline">GOOD CARS. GOOD ROADS. BETTER COMPANY. ✳ &nbsp; MADE FOR THE DRIVE.</div>
    <!-- component:header -->
    <main id="main" class="jr-main" tabindex="-1">
      ${content}
    </main>
    <!-- component:footer -->
    <script type="module" src="site.js"></script>
  </body>
</html>`;
}
