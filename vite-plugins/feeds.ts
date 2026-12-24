import type { Plugin } from "vite";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { renderCaseStudy } from "../src/lib/caseStudyHtml";

const SITE_URL = "https://rukawaanalytics.com";
const SITE_NAME = "Rukawa Analytics";
const WORK_TITLE = `Case Studies | ${SITE_NAME}`;
const WORK_DESCRIPTION =
  "Case studies on the systems behind my esports analysis: Draft Room for Brawl Stars, Scout HQ for League of Legends, the Clash Royale tooling behind World Finals prep, and data projects beyond esports.";
const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;

// Standalone project pages outside /work. They get the same prerendered head
// as the case studies, so a shared link previews the project itself instead
// of the Clash Royale homepage.
const PROJECT_PAGES = [
  {
    route: "strompreis",
    title: `Strompreis-Kompass | ${SITE_NAME}`,
    description:
      "Wann ist Strom am günstigsten? Börsenstrompreise, Wind- und Solarerzeugung und negative Preise, laufend aktualisiert aus den offiziellen Daten der Bundesnetzagentur (SMARD).",
    image: "/og/strompreis.png",
  },
  {
    route: "race-strategy",
    title: `Race Strategy Lab | ${SITE_NAME}`,
    description:
      "Tyre strategy, tyre wear, race pace and pit stop analysis for every Grand Prix since 2023, built on OpenF1 data.",
    image: "/og/race-strategy.png",
  },
  {
    route: "off-the-clock",
    title: `Off the clock | ${SITE_NAME}`,
    description:
      "What Till Oscar Jacob (Rukawa) does away from battle logs: No-Gi grappling, espresso, detective novels and fragrance.",
    image: "/og/default.jpg",
  },
];

interface CaseStudyMeta {
  slug: string;
  title: string;
  summary: string;
  date: string;
  /** Last change of the .md file (git), falls back to date */
  modified: string;
  eyebrow: string;
  role: string;
  stack: string;
  ogImage?: string;
  /** Markdown body without frontmatter */
  body: string;
}

/**
 * Date (YYYY-MM-DD) of the last commit that touched a file. Needs the full history in CI
 * (actions/checkout with fetch-depth: 0); without git it returns null and callers fall back.
 */
function lastCommitDate(file: string): string | null {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cs", "--", file], { encoding: "utf-8" }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(out) ? out : null;
  } catch {
    return null;
  }
}

function parseFrontmatter(raw: string): Record<string, string> {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const data: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) continue;
    data[line.slice(0, separatorIndex).trim()] = line.slice(separatorIndex + 1).trim();
  }
  return data;
}

function loadCaseStudies(root: string): CaseStudyMeta[] {
  const dir = path.join(root, "src/content/case-studies");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const file = path.join(dir, f);
      const raw = fs.readFileSync(file, "utf-8");
      const data = parseFrontmatter(raw);
      const date = data.date ?? "";
      const modified = [data.updated, lastCommitDate(file), date].filter(Boolean).sort().pop() ?? date;
      return {
        slug: data.slug ?? f.replace(/\.md$/, ""),
        title: data.title ?? "",
        summary: data.summary ?? "",
        date,
        modified,
        eyebrow: data.eyebrow ?? "",
        role: data.role ?? "",
        stack: data.stack ?? "",
        ogImage: data.ogImage || undefined,
        body: raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, ""),
      };
    })
    .filter((s) => s.title)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

// Attribute-safe escaping for values injected into the HTML head.
const escapeAttr = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const absoluteUrl = (url: string) => (/^https?:\/\//.test(url) ? url : `${SITE_URL}${url.startsWith("/") ? "" : "/"}${url}`);

function buildSitemap(studies: CaseStudyMeta[], homeModified: string | null): string {
  const newestStudy = studies.map((s) => s.modified).filter(Boolean).sort().pop() ?? null;
  const staticUrls: { loc: string; priority: string; lastmod?: string | null }[] = [
    { loc: "/", priority: "1.0", lastmod: homeModified },
    { loc: "/work", priority: "0.8", lastmod: newestStudy },
    ...PROJECT_PAGES.map((page) => ({ loc: `/${page.route}`, priority: "0.6" })),
  ];
  const entry = (loc: string, priority: string, lastmod?: string | null) =>
    `  <url>\n    <loc>${SITE_URL}${loc}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n    <priority>${priority}</priority>\n  </url>`;
  const urls = [
    ...staticUrls.map((u) => entry(u.loc, u.priority, u.lastmod)),
    ...studies.map((s) => entry(`/work/${s.slug}`, "0.8", s.modified || s.date)),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join(
    "\n",
  )}\n</urlset>\n`;
}

function buildRss(studies: CaseStudyMeta[]): string {
  const items = studies
    .map((s) => {
      const link = `${SITE_URL}/work/${s.slug}`;
      const pubDate = s.date ? new Date(s.date).toUTCString() : new Date().toUTCString();
      return `    <item>\n      <title>${escapeXml(s.title)}</title>\n      <link>${link}</link>\n      <guid>${link}</guid>\n      <pubDate>${pubDate}</pubDate>\n      <description>${escapeXml(
        s.summary,
      )}</description>\n    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0">\n  <channel>\n    <title>${SITE_NAME} — Case Studies</title>\n    <link>${SITE_URL}/work</link>\n    <description>${escapeXml(WORK_DESCRIPTION)}</description>\n    <language>en</language>\n${items}\n  </channel>\n</rss>\n`;
}

interface PageMeta {
  title: string;
  description: string;
  url: string;
  image: string;
  type: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  /** Page-specific schema.org graph; replaces the home page's Person/FAQ block */
  jsonLd?: object[];
  /** Readable page content for crawlers that don't run JavaScript; replaces the home page's <main> */
  mainHtml?: string;
}

/**
 * Takes the built dist/index.html and swaps in page-specific head tags.
 *
 * Why: the site renders client-side, so every URL is served the same
 * index.html. Link previews (LinkedIn, Discord, X, Slack) and most crawlers
 * don't execute JavaScript - they read the raw HTML head. Without this, every
 * case study link would preview as the homepage.
 *
 * Existing tags are removed first and then re-added as one block, rather
 * than edited in place, so the result never ends up with duplicates.
 */
function renderPage(template: string, meta: PageMeta): string {
  // The home page's Person/FAQ block describes the home page; a page with its own graph drops it
  const base = meta.jsonLd ? template.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/, "") : template;
  const stripped = base
    .replace(/<title>[\s\S]*?<\/title>/, "")
    .replace(
      /<meta\s+(?:name|property)="(?:description|og:site_name|og:title|og:description|og:url|og:type|og:image|twitter:title|twitter:description|twitter:image|article:published_time|article:modified_time)"[^>]*>/g,
      "",
    )
    .replace(/<link\s+rel="canonical"[^>]*>/g, "");

  const tags = [
    `<title>${escapeAttr(meta.title)}</title>`,
    `<meta name="description" content="${escapeAttr(meta.description)}" />`,
    `<link rel="canonical" href="${escapeAttr(meta.url)}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${escapeAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(meta.description)}" />`,
    `<meta property="og:url" content="${escapeAttr(meta.url)}" />`,
    `<meta property="og:image" content="${escapeAttr(meta.image)}" />`,
    `<meta name="twitter:title" content="${escapeAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(meta.image)}" />`,
    meta.publishedTime ? `<meta property="article:published_time" content="${escapeAttr(meta.publishedTime)}" />` : "",
    meta.modifiedTime ? `<meta property="article:modified_time" content="${escapeAttr(meta.modifiedTime)}" />` : "",
    meta.jsonLd
      ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": meta.jsonLd }).replace(/</g, "\\u003c")}</script>`
      : "",
  ]
    .filter(Boolean)
    .map((t) => `    ${t}`)
    .join("\n");

  let html = stripped.replace("</head>", `${tags}\n  </head>`);
  if (meta.mainHtml) {
    html = html
      .replace(/<main id="top">[\s\S]*?<\/main>/, `<main id="top" class="static-page">\n${meta.mainHtml}\n</main>`)
      .replace("</head>", `<style>.static-page{max-width:46rem;margin:0 auto;padding:3rem 1.25rem 4rem}.static-page img{max-width:100%;height:auto;border-radius:8px;margin:1.5rem 0}.static-page h2{margin-top:2.5rem}.static-page dl{display:grid;grid-template-columns:7rem 1fr;gap:.25rem 1rem;margin:1.5rem 0}.static-page li{margin:1.25rem 0}</style>\n  </head>`)
      .replace(/<a class="skip"[^>]*>[\s\S]*?<\/a>\s*/, "")
      .replace(/<div class="stub"[\s\S]*?<\/div>\s*/, "");
  }
  return html;
}

function writePage(outDir: string, routePath: string, html: string) {
  const dir = path.join(outDir, routePath);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
}


// ---------------------------------------------------------------------------
// Readable pages and structured data for crawlers that don't run JavaScript
// (search engines on first pass, AI assistants and answer engines)
// ---------------------------------------------------------------------------

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Minimal Person node every page links to; the full profile lives on the home page. */
const personRef = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: "Rukawa",
  alternateName: "Till Oscar Jacob",
  url: `${SITE_URL}/`,
  jobTitle: "Esports Analyst",
  sameAs: ["https://twitter.com/RukawaAnalyst", "https://www.linkedin.com/in/till-oscar-jacob-846403358"],
};
const websiteRef = { "@type": "WebSite", "@id": WEBSITE_ID, url: `${SITE_URL}/`, name: SITE_NAME, publisher: { "@id": PERSON_ID }, inLanguage: "en" };

const breadcrumbs = (items: [string, string][]) => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map(([name, url], i) => ({ "@type": "ListItem", position: i + 1, name, item: url })),
});

const pageFooter = `<nav aria-label="More"><p><a href="/">Home</a> · <a href="/work">Case studies</a> · <a href="/#contact">Contact</a> · <a href="mailto:till@rukawaanalytics.com">till@rukawaanalytics.com</a></p></nav>`;

function caseStudyHtml(study: CaseStudyMeta): string {
  const body = renderCaseStudy(study.body);
  const facts = [
    study.role && `<dt>Role</dt><dd>${escapeHtml(study.role)}</dd>`,
    study.stack && `<dt>Stack</dt><dd>${escapeHtml(study.stack)}</dd>`,
    study.date && `<dt>Published</dt><dd><time datetime="${study.date}">${study.date}</time></dd>`,
    study.modified && study.modified !== study.date && `<dt>Updated</dt><dd><time datetime="${study.modified}">${study.modified}</time></dd>`,
  ].filter(Boolean).join("");
  return `<article class="wrap">
<p><a href="/work">Case studies</a>${study.eyebrow ? ` · ${escapeHtml(study.eyebrow)}` : ""}</p>
<h1>${escapeHtml(study.title)}</h1>
<p>${escapeHtml(study.summary)}</p>
<p>By <a href="/" rel="author">Till Oscar Jacob (Rukawa)</a>, esports analyst.</p>
${facts ? `<dl>${facts}</dl>` : ""}
${body}
</article>
${pageFooter}`;
}

function caseStudyGraph(study: CaseStudyMeta, image: string): object[] {
  const url = `${SITE_URL}/work/${study.slug}`;
  return [
    websiteRef,
    personRef,
    {
      "@type": "Article",
      "@id": `${url}#article`,
      headline: study.title,
      description: study.summary,
      url,
      mainEntityOfPage: url,
      image,
      ...(study.date ? { datePublished: study.date } : {}),
      ...(study.modified ? { dateModified: study.modified } : {}),
      author: { "@id": PERSON_ID },
      publisher: { "@id": PERSON_ID },
      isPartOf: { "@id": WEBSITE_ID },
      inLanguage: /in German/i.test(study.eyebrow) ? "de" : "en",
      ...(study.eyebrow ? { about: study.eyebrow.split("·").map((t) => t.trim()).filter(Boolean) } : {}),
    },
    breadcrumbs([["Home", `${SITE_URL}/`], ["Case studies", `${SITE_URL}/work`], [study.title, url]]),
  ];
}

function workIndexHtml(studies: CaseStudyMeta[]): string {
  const items = studies
    .map((s) => `<li><h2><a href="/work/${s.slug}">${escapeHtml(s.title)}</a></h2>${s.eyebrow ? `<p>${escapeHtml(s.eyebrow)}</p>` : ""}<p>${escapeHtml(s.summary)}</p></li>`)
    .join("\n");
  return `<section class="wrap">
<h1>Case studies</h1>
<p>${escapeHtml(WORK_DESCRIPTION)}</p>
<ul>
${items}
</ul>
</section>
${pageFooter}`;
}

function workIndexGraph(studies: CaseStudyMeta[]): object[] {
  return [
    websiteRef,
    personRef,
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/work#page`,
      url: `${SITE_URL}/work`,
      name: "Case studies",
      description: WORK_DESCRIPTION,
      isPartOf: { "@id": WEBSITE_ID },
      author: { "@id": PERSON_ID },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: studies.map((s, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE_URL}/work/${s.slug}`, name: s.title })),
      },
    },
    breadcrumbs([["Home", `${SITE_URL}/`], ["Case studies", `${SITE_URL}/work`]]),
  ];
}

function projectHtml(page: (typeof PROJECT_PAGES)[number]): string {
  const name = page.title.replace(` | ${SITE_NAME}`, "");
  return `<section class="wrap">
<h1>${escapeHtml(name)}</h1>
<p>${escapeHtml(page.description)}</p>
<p>A project by <a href="/" rel="author">Till Oscar Jacob (Rukawa)</a>. The interactive page needs JavaScript.</p>
</section>
${pageFooter}`;
}

function projectGraph(page: (typeof PROJECT_PAGES)[number]): object[] {
  const url = `${SITE_URL}/${page.route}`;
  const name = page.title.replace(` | ${SITE_NAME}`, "");
  return [
    websiteRef,
    personRef,
    { "@type": "WebPage", "@id": `${url}#page`, url, name, description: page.description, isPartOf: { "@id": WEBSITE_ID }, author: { "@id": PERSON_ID } },
    breadcrumbs([["Home", `${SITE_URL}/`], [name, url]]),
  ];
}

/**
 * /llms.txt (https://llmstxt.org): a short, plain map of the site for AI assistants, and /llms-full.txt with
 * the full text of every case study, so answer engines can quote the work without running the site.
 */
function buildLlmsTxt(studies: CaseStudyMeta[]): string {
  const work = studies.map((s) => `- [${s.title}](${SITE_URL}/work/${s.slug}): ${s.eyebrow ? `${s.eyebrow}. ` : ""}${s.summary}`).join("\n");
  const projects = PROJECT_PAGES.map((p) => `- [${p.title.replace(` | ${SITE_NAME}`, "")}](${SITE_URL}/${p.route}): ${p.description}`).join("\n");
  return `# ${SITE_NAME}

> Till Oscar Jacob, known as Rukawa, is an esports analyst from Germany. He turns raw match logs into opponent reports and match prep. In Clash Royale the players he prepared, Morten and Viiper, finished Top 4 and Top 8 at the CRL World Finals 2026. For 2027 he works on League of Legends and Brawl Stars, with his own scouting tools: Scout HQ (League of Legends) and Draft Room (Brawl Stars).

- Role: esports analyst (opponent research, draft and ban prep, match-day sheets, own analysis software)
- Games: Clash Royale (since 2019), League of Legends, Brawl Stars
- Open to: League of Legends and Brawl Stars teams for the 2027 season, remote, all regions
- Contact: till@rukawaanalytics.com · X @RukawaAnalyst · Discord rukawa03 · ${SITE_URL}/#contact

## Case studies

${work}

## Projects

${projects}

## What others say

- [Morten on X, 8 Nov 2026](https://x.com/mortenroyale/status/2119305735058203116): "TOP 4 IN CRL WORLD FINALS! Really proud of @trainerlore and @RukawaAnalyst, they spent so much time preparing and helping me."

## More

- [Home](${SITE_URL}/): results, testimonials and contact
- [Full text of all case studies](${SITE_URL}/llms-full.txt)
`;
}

/** Case study text without page-only markup: a video becomes a link, image sizes go, links are absolute. */
function plainMarkdown(body: string): string {
  return body
    .trim()
    .replace(/<video[^>]*aria-label="([^"]*)"[^>]*>\s*<source src="([^"]+)"[\s\S]*?<\/video>/g, "[Video: $1]($2)")
    .replace(/ "\d+x\d+"\)/g, ")")
    .replace(/\]\(\//g, `](${SITE_URL}/`);
}

function buildLlmsFullTxt(studies: CaseStudyMeta[]): string {
  const parts = studies.map((s) => `# ${s.title}

URL: ${SITE_URL}/work/${s.slug}
${s.eyebrow ? `Topic: ${s.eyebrow}\n` : ""}${s.role ? `Role: ${s.role}\n` : ""}${s.stack ? `Stack: ${s.stack}\n` : ""}Published: ${s.date}${s.modified && s.modified !== s.date ? `, updated ${s.modified}` : ""}
Author: Till Oscar Jacob (Rukawa)

${s.summary}

${plainMarkdown(s.body)}
`);
  return `# ${SITE_NAME}: case studies in full\n\nBy Till Oscar Jacob (Rukawa), esports analyst. Index: ${SITE_URL}/llms.txt\n\n${parts.join("\n---\n\n")}`;
}

/**
 * At build time, from src/content/case-studies/*.md and PROJECT_PAGES:
 *  - /sitemap.xml and /rss.xml
 *  - /work/index.html, /work/<slug>/index.html and /<project>/index.html
 *    with their own title, description, canonical URL and social preview tags
 *
 * Add a new case study .md file and all of it regenerates on the next
 * build - no manual step.
 */
export function feedsPlugin(): Plugin {
  return {
    name: "generate-feeds",
    apply: "build",
    closeBundle() {
      const root = process.cwd();
      const outDir = path.join(root, "dist");
      if (!fs.existsSync(outDir)) return;

      const studies = loadCaseStudies(root);
      fs.writeFileSync(path.join(outDir, "sitemap.xml"), buildSitemap(studies, lastCommitDate(path.join(root, "index.html"))));
      fs.writeFileSync(path.join(outDir, "rss.xml"), buildRss(studies));
      fs.writeFileSync(path.join(outDir, "llms.txt"), buildLlmsTxt(studies));
      fs.writeFileSync(path.join(outDir, "llms-full.txt"), buildLlmsFullTxt(studies));

      const templatePath = path.join(outDir, "index.html");
      if (!fs.existsSync(templatePath)) return;
      const template = fs.readFileSync(templatePath, "utf-8");

      // Case studies without their own ogImage inherit the site-wide one, so
      // fixing the homepage preview image fixes every page at once.
      const defaultImage =
        template.match(/<meta\s+property="og:image"\s+content="([^"]*)"/)?.[1] ?? `${SITE_URL}/favicon.svg`;

      writePage(
        outDir,
        "work",
        renderPage(template, {
          title: WORK_TITLE,
          description: WORK_DESCRIPTION,
          url: `${SITE_URL}/work`,
          image: defaultImage,
          type: "website",
          jsonLd: workIndexGraph(studies),
          mainHtml: workIndexHtml(studies),
        }),
      );

      for (const page of PROJECT_PAGES) {
        writePage(
          outDir,
          page.route,
          renderPage(template, {
            title: page.title,
            description: page.description,
            url: `${SITE_URL}/${page.route}`,
            image: absoluteUrl(page.image),
            type: "website",
            jsonLd: projectGraph(page),
            mainHtml: projectHtml(page),
          }),
        );
      }

      for (const study of studies) {
        const image = study.ogImage ? absoluteUrl(study.ogImage) : defaultImage;
        writePage(
          outDir,
          path.join("work", study.slug),
          renderPage(template, {
            title: `${study.title} | ${SITE_NAME}`,
            description: study.summary,
            url: `${SITE_URL}/work/${study.slug}`,
            image,
            type: "article",
            publishedTime: study.date || undefined,
            modifiedTime: study.modified || undefined,
            jsonLd: caseStudyGraph(study, image),
            mainHtml: caseStudyHtml(study),
          }),
        );
      }
    },
  };
}
