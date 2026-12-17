// Run from site root with Playwright and Chrome. No live network or orders.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const origin = "https://cupge.com";
const pages = { ka: "/", ru: "/ru/", en: "/en/" };
(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    for (const js of [false,true]) {
      for (const [lang,path] of Object.entries(pages)) {
        const page = await browser.newPage({javaScriptEnabled:js});
        page.setDefaultTimeout(4000);
        const errors = [];
        page.on("pageerror", e => errors.push(e.message));
        await page.route("**/*", route => {
          const url = new URL(route.request().url());
          if (url.hostname === "script.google.com") return route.fulfill({json:{ok:true,leadId:"1025"}});
          if (url.origin !== origin) return route.abort();
          const file = "." + url.pathname + (url.pathname.endsWith("/") ? "index.html" : "");
          if (!fs.existsSync(file)) { errors.push(file); return route.abort(); }
          return route.fulfill({path:file});
        });
        await page.goto(origin + path);
        const attr = (sel,key="href") => page.locator(sel).getAttribute(key);
        assert.equal(await attr("html","lang"),lang === "ka" ? "ka-GE" : lang);
        assert.equal(await attr("link[rel=canonical]"),origin+path);
        assert.equal(await attr('[property="og:url"]',"content"),origin+path);
        assert.equal(await page.locator("h1").count(),1);
        for (const [code,p] of Object.entries({...pages,"x-default":"/"}))
          assert.equal(await attr("link[hreflang="+code+"]"),origin+p);
        const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())["@graph"];
        assert.equal(graph.filter(n=>n["@type"]==="Product").length,12);
        assert.equal(graph.filter(n=>n.priceCurrency==="GEL").length,24);
        assert.equal(graph.find(n=>n["@type"]==="WebPage").url,origin+path);
        assert.equal(await page.locator(".product-card").count(),12);
        for (const width of [320,390,1440]) {
          await page.setViewportSize({width,height:850});
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),lang+" overflow "+width);
        }
        if (js) {
          await page.click("[data-catalog-section=retail]");
          await page.click("[data-add-cart=retail-white-150]");
          await page.fill("input[name=name]","TEST");
          await page.fill("input[name=phone]","+995555000000");
          await page.click("[data-lang=en]");
          assert.equal(await attr("link[rel=canonical]"),origin+"/en/");
          await page.click("button[type=submit]");
          await page.getByText(/1025/).first().waitFor();
          await page.goto(origin+"/?lang="+lang);
          await page.waitForSelector("[data-add-cart]");
          assert.equal(await attr("link[rel=canonical]"),origin+path);
        }
        assert.deepEqual(errors,[]);
        console.log(lang,js,"OK");
        await page.close();
      }
    }
  } finally { await browser.close(); }
})();
