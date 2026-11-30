const fs = require("fs");
const path = require("path");
const { SOCIETY } = require("./logic");

const INDEX = path.join(__dirname, "..", "public", "index.html");

const PAGES = {
  calle: {
    id: "calle",
    path: "/",
    view: "mapa",
    topic: "",
    title: "Quejas de la calle en el mapa de España · El Pueblo Tiene la Opinión",
    description:
      "Señala baches, farolas, aceras y basura en tu municipio. Voluntario: no es un parte oficial del ayuntamiento.",
  },
  sociedad: {
    id: "sociedad",
    path: "/sociedad",
    view: "sociedad",
    topic: "",
    title: "Ideas para mejorar la sociedad: sanidad, empleo e impuestos · El Pueblo Tiene la Opinión",
    description:
      "Quien tiene cuenta propone ideas sobre sanidad, educación, empleo, impuestos y vivienda. Los insultos no se publican. No es el mapa de la calle.",
  },
  gobierno: {
    id: "gobierno",
    path: "/gobierno",
    view: "gobierno",
    topic: "",
    title: "Control al gobierno: se abre cuando empiece a gobernar · El Pueblo Tiene la Opinión",
    description:
      "Cuando haya un gobierno, aquí se podrá valorar cada día la gestión, las medidas y el programa. Esa página todavía no está en marcha.",
  },
};

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function topicPage(id) {
  const topic = SOCIETY.find(([key]) => key === id);
  if (!topic) return null;
  const [key, label] = topic;
  const name = label.toLowerCase();
  return {
    id: "sociedad",
    path: `/sociedad/${key}`,
    view: "sociedad",
    topic: key,
    heading: `Ideas sobre ${name}`,
    title: `Ideas sobre ${name} · El Pueblo Tiene la Opinión`,
    description: `Propuestas de personas registradas sobre ${name}. Los insultos no se publican. No es el mapa de la calle.`,
  };
}

function topicLinks(active) {
  const all = `<a href="/sociedad"${active ? "" : ' class="is-on"'}>Todos</a>`;
  const rest = SOCIETY.map(([id, label]) => {
    const on = id === active ? ' class="is-on"' : "";
    return `<a href="/sociedad/${id}"${on}>${escapeHtml(label)}</a>`;
  }).join("");
  return all + rest;
}

function publicPaths() {
  return [PAGES.calle, PAGES.sociedad, ...SOCIETY.map(([id]) => topicPage(id)), PAGES.gobierno];
}

function renderPage(spec, origin) {
  const url = `${origin}${spec.path === "/" ? "/" : spec.path}`;
  let html = fs.readFileSync(INDEX, "utf8");
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(spec.title)}</title>`);
  html = html.replace(
    /<meta name="description" content="[^"]*">/,
    `<meta name="description" content="${escapeHtml(spec.description)}">`
  );
  const ld = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: spec.title,
    description: spec.description,
    url,
    inLanguage: "es-ES",
    isPartOf: {
      "@type": "WebSite",
      name: "El Pueblo Tiene la Opinión",
      url: `${origin}/`,
    },
  };
  const head = [
    `<link rel="canonical" href="${escapeHtml(url)}">`,
    `<meta property="og:title" content="${escapeHtml(spec.title)}">`,
    `<meta property="og:description" content="${escapeHtml(spec.description)}">`,
    `<meta property="og:url" content="${escapeHtml(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="es_ES">`,
    `<meta name="twitter:card" content="summary">`,
    `<script type="application/ld+json">${JSON.stringify(ld)}</script>`,
  ].join("\n  ");
  html = html.replace("</head>", `  ${head}\n</head>`);
  html = html.replace(/<body[^>]*>/, `<body data-page="${spec.id}" data-topic="${escapeHtml(spec.topic)}">`);
  html = html.replace("<!--topics-->", topicLinks(spec.topic));
  if (spec.heading) {
    html = html.replace(
      /<h1 id="society-heading">[^<]*<\/h1>/,
      `<h1 id="society-heading">${escapeHtml(spec.heading)}</h1>`
    );
  }
  if (spec.view !== "mapa") {
    html = html.replace(
      '<section class="view map-layout" data-view="mapa">',
      '<section class="view map-layout" data-view="mapa" hidden>'
    );
    html = html.replace(
      `<section class="view view-page" data-view="${spec.view}" hidden>`,
      `<section class="view view-page" data-view="${spec.view}">`
    );
  }
  return html;
}

function sitemapXml(origin) {
  const body = publicPaths()
    .map(
      (page) =>
        `  <url><loc>${escapeHtml(origin)}${page.path === "/" ? "/" : escapeHtml(page.path)}</loc><lastmod>2026-11-30</lastmod></url>`
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

function robotsTxt(origin) {
  return `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /uploads/\n\nSitemap: ${origin}/sitemap.xml\n`;
}

module.exports = { PAGES, topicPage, renderPage, sitemapXml, robotsTxt };
