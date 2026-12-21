// Run from repository root after editing index.html, translations or catalog.
const fs = require("node:fs");
const vm = require("node:vm");
const read = file => fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const template = read("index.html");
const products = JSON.parse(read("data/products.json"));
const context = vm.createContext({ window: { addEventListener() {} }, URL, products });
for (const name of ["i18n", "schema", "products"]) vm.runInContext(read("js/" + name + ".js"), context);
const escape = value => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const urls = [];
for (const lang of ["ka", "ru", "en"]) {
  context.lang = lang;
  const [meta, tr, graph] = vm.runInContext("[SEO_META[lang], I18N[lang], buildGraph(lang, products)]", context);
  const factory = new URL("production.html", meta.canonical);
  urls.push(meta.canonical, factory.href);
  const table = products.map(p => {
    if (!["InStock", "BackOrder"].includes(p.availability)) throw new Error("Invalid availability: " + p.id);
    const name = tr["product." + p.group] + " " + p.volume + " ml";
    return "          <article class=\"product-card\"><div><h3>" + escape(name) + "</h3><p>" +
      '<span class="stock-status" data-stock="' + p.availability + '">' + escape(tr["stock." + p.availability]) + '</span>' +
      escape(tr["spec.cartonPrice"] + " (" + p.cartonQuantity + "): " + p.cartonPrice + " " + tr["currency.gel"]) +
      "</p><p>" + escape(tr["spec.unitPrice"] + ": " + (p.unitPrice ? p.unitPrice + " " + tr["currency.gel"] : tr["price.onRequest"])) +
      "</p></div></article>";
  }).join("\n");
  const html = template.replace(/<html lang="[^"]+">/, '<html lang="' + meta.lang + '">')
    .replace(/(class="production-more" href=")[^"]+/, "$1" + factory.pathname)
    .replace(/<title>.*?<\/title>/, "<title>" + escape(meta.title) + "</title>")
    .replace(/<link rel="canonical" href="[^"]+">/, '<link rel="canonical" href="' + meta.canonical + '">')
    .replace(/(<meta (?:name|property)="(?:og:)?(description|locale|title|url)" content=")[^"]*/g,
      (_, start, key) => start + escape(({ locale: meta.ogLocale, url: meta.canonical })[key] || meta[key]))
    .replace(/(<script type="application\/ld\+json">)[\s\S]*?<\/script>/,
      (_, start) => start + "\n" + JSON.stringify(graph).replaceAll("<", "\\u003c") + "\n    </script>")
    .replace(/(data-i18n="([^"]+)">)[^<]*/g, (_, start, key) => start + escape(tr[key]))
    .replace(/(href="[^"]+") (?:class="active" )?data-lang="(\w+)"/g,
      (_, href, code) => href + (code === lang ? ' class="active"' : '') + ' data-lang="' + code + '"')
    .replace(/(<div class="product-grid" data-products><\/div>)(?:\s*<noscript>[\s\S]*?<\/noscript>)?/,
      (_, grid) => grid + '\n        <noscript><div class="product-grid">\n' + table + '\n        </div></noscript>');
  const dir = lang === "ka" ? "." : lang;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dir + "/index.html", html);
}
fs.writeFileSync("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(url => "  <url><loc>" + url + "</loc></url>").join("\n") + "\n</urlset>\n");
