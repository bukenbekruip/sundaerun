import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { load } from "cheerio";
import { canonicalJournalPage, journalPages } from "../scripts/journal.mjs";
import { renderWebsitePage, sitePages } from "../scripts/website.mjs";

test("Culture links to five complete magazine articles and preserves its previous sections", async () => {
  const $ = load(await renderWebsitePage("culture"));
  const links = $(".jr-card a")
    .map((_, el) => $(el).attr("href"))
    .get();
  assert.equal(links.length, 5);
  assert.equal(new Set(links).size, 5);
  assert.equal($(".jr-card img").length, 5);
  assert.equal($('a[href="#journal"]').length, 1);
  assert.match($("#main").text(), /Culture comes first/);
  assert.match($("#main").text(), /The miles make the memories/);
  for (const link of links) {
    assert.match(link, /-1\.html$/);
    assert.ok(sitePages.includes(link.replace(/\.html$/, "")));
  }
  assert.equal(
    $(".jr-count").filter((_, el) => / min read$/.test($(el).text())).length,
    5,
  );
});

test("every feature presents four sections, all images and sources in one document", async () => {
  const articles = JSON.parse(
    await readFile("public/website/data/journal.json", "utf8"),
  );
  assert.equal(journalPages.length, articles.length * 3);
  for (const story of articles) {
    assert.equal(story.pages.length, 4);
    assert.ok(
      (await stat(`public/website/assets/journal/${story.slug}.webp`)).size >
        1000,
    );
    const $ = load(await renderWebsitePage(`journal-${story.slug}-1`));
    assert.equal($("main h1").text(), story.title);
    assert.equal($(".jr-section").length, 4);
    assert.equal($(".jr-hero img, .jr-detail img").length, 2);
    assert.equal(
      $(".jr-hero img").attr("src"),
      `assets/journal/${story.slug}.webp`,
    );
    const detail = $("#section-2 .jr-detail");
    const detailSrc = detail.find("img").attr("src");
    assert.equal(detailSrc, `assets/journal/${story.slug}-detail.webp`);
    assert.ok((await stat(`public/website/${detailSrc}`)).size > 1000);
    assert.equal(detail.find("img").attr("alt"), story.detail.alt);
    assert.equal(
      detail.find(".jr-image-credit a").eq(0).attr("href"),
      new URL(story.detail.source).href,
    );
    assert.equal(
      detail.find(".jr-image-credit a").eq(1).attr("href"),
      new URL(story.detail.licenseUrl).href,
    );
    assert.ok(detail.find("figcaption").text().includes(story.detail.caption));
    if (story.detail.related)
      assert.equal(
        detail.find(".jr-image-related").attr("href"),
        new URL(story.detail.related.url).href,
      );
    assert.match(
      $(".jr-hero figcaption").text(),
      /^Illustration(?:: | inspired by )/,
    );
    assert.doesNotMatch($("main figcaption").text(), /AI.generated/i);
    assert.equal($(".jr-diagram").length, 0);
    assert.equal($("#section-3 .jr-callout").length, 1);
    assert.equal($("#section-3 .jr-callout h3").text(), story.callout.title);
    assert.equal(
      $("#section-3 .jr-callout .jr-kicker").text(),
      story.callout.kicker,
    );
    assert.equal($("#section-3 .jr-callout-copy").text(), story.callout.text);
    assert.equal($(".jr-sources a").length, story.sources.length);
    assert.equal(
      $('a[href="culture.html"][aria-current="location"]').length,
      1,
    );
    assert.equal($("main [rel=next], main [rel=prev]").length, 0);
    for (const [i, section] of story.pages.entries()) {
      const node = $(`section#section-${i + 1}`);
      assert.equal(node.find(".jr-section-head h2").text(), section.title);
      assert.deepEqual(
        node
          .find(".jr-copy p")
          .map((_, el) => $(el).text())
          .get(),
        section.paragraphs,
      );
    }
  }
});

test("older part links refresh to the same section and offer a fallback link", async () => {
  const articles = JSON.parse(
    await readFile("public/website/data/journal.json", "utf8"),
  );
  for (const story of articles)
    for (const n of [2, 3]) {
      const key = `journal-${story.slug}-${n}`;
      const canonical = `journal-${story.slug}-1`;
      const target = `${canonical}.html#section-${n}`;
      assert.equal(canonicalJournalPage(key), canonical);
      const $ = load(await renderWebsitePage(key));
      assert.equal(
        $('meta[http-equiv="refresh"]').attr("content"),
        `0;url=${target}`,
      );
      assert.equal($('meta[name="robots"]').attr("content"), "noindex,follow");
      assert.equal($(`main a[href="${target}"]`).length, 1);
    }
});
