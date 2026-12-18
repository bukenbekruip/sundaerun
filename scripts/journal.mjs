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
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(story.slug) || story.pages.length < 3)
    throw new Error(`Invalid magazine feature: ${story.slug}`);
  story.pages.forEach((page, n) => {
    const key = id(story.slug, n + 1);
    if (pageMap.has(key)) throw new Error(`Duplicate journal page: ${key}`);
    pageMap.set(key, { story, page, index, n: n + 1 });
  });
}
export const journalPages = [...pageMap.keys()];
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
      <span class="jr-kicker">${num(i + 1)} / ${esc(story.category)} <span class="jr-count">${story.pages.length} pages</span></span>
      <h3>${esc(story.title)}</h3><p>${esc(story.deck)}</p>
      <span class="jr-read">Read the feature <span aria-hidden="true">→</span></span>
    </div></a>
  </article>`,
    )
    .join("")}</div></div></section>`;
}

export function renderJournalPage(key) {
  const { story, page, index, n } = pageMap.get(key);
  const count = story.pages.length;
  const lbl = ["The opener", "Closer look", "The takeaway"];
  const teaser =
    n === 1
      ? `<p class="jr-deck">${esc(story.deck)}</p>`
      : `<p class="jr-deck">${esc(story.title)}</p>`;
  const pageTitle = n === 1 ? story.title : page.title;
  const lead =
    n === 1
      ? `<figure class="jr-hero">${hero(story)}<figcaption>${note(story)}</figcaption></figure>`
      : "";
  const side =
    n === 2
      ? `<aside><figure class="jr-detail">${hero(story, "", true)}<figcaption>Detail · ${note(story)}</figcaption></figure>${facts(story)}</aside>`
      : n === count
        ? `<aside>${diagram(story)}${sources(story)}</aside>`
        : "";
  const buttons = story.pages
    .map(
      (p, i) =>
        `<a href="${link(story.slug, i + 1)}" aria-label="Page ${i + 1} of ${count}: ${esc(p.title)}"${n === i + 1 ? ' aria-current="step"' : ""}>${num(i + 1)}</a>`,
    )
    .join("");
  const nextStory = articles[index + 1];
  const next =
    n < count
      ? `<a rel="next" class="jr-next" href="${link(story.slug, n + 1)}">Next page <span aria-hidden="true">→</span></a>`
      : nextStory
        ? `<a class="jr-next" href="${link(nextStory.slug, 1)}">Next feature <span aria-hidden="true">→</span></a>`
        : `<a class="jr-next" href="culture.html#journal">Back to the issue <span aria-hidden="true">→</span></a>`;
  const prev =
    n > 1
      ? `<a rel="prev" href="${link(story.slug, n - 1)}"><span aria-hidden="true">←</span> Previous page</a>`
      : `<a href="culture.html#journal"><span aria-hidden="true">←</span> All stories</a>`;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="theme-color" content="#fcf6ea" />
    <meta name="description" content="${esc(story.deck)}" />
    <title>${esc(story.title)} • Page ${n} | Sundae Run Culture</title>
    <link rel="icon" href="assets/logo-shirt.webp" type="image/webp" />
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body>
    <div class="topline">GOOD CARS. GOOD ROADS. BETTER COMPANY. ✳ &nbsp; MADE FOR THE DRIVE.</div>
    <!-- component:header -->
    <main id="main" class="jr-main" tabindex="-1">
      <article class="jr-sheet ${n === 1 ? "jr-opening" : "jr-inside"}">
        <div class="jr-running-head"><a href="culture.html#journal">THE LONG WAY HOME</a><span>ISSUE 01 / FEATURE ${num(index + 1)}</span></div>
        <header class="jr-story-head"><span class="jr-kicker">${esc(story.category)} / ${esc(lbl[n - 1] ?? "Feature")}</span>
          <h1>${esc(pageTitle)}</h1>${teaser}
        </header>
        ${lead}
        <div class="jr-layout${side ? "" : " jr-single"}">${bodyCopy(page)}${side}</div>
        <nav class="jr-pager" aria-label="Feature pages">
          <div class="jr-numbered">${buttons}</div>
          <div class="jr-turn">${prev}${next}</div>
        </nav>
        <div class="jr-folio"><span>SUNDAE RUN / CULTURE</span><span>${num(n)} / ${num(count)}</span></div>
      </article>
    </main>
    <!-- component:footer -->
    <script type="module" src="site.js"></script>
  </body>
</html>`;
}
