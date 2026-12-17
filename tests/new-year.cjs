// Run: node tests/new-year.cjs (Playwright must be installed).
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');
const base = path.resolve(__dirname, '..');
const mime = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.webp':'image/webp', '.png':'image/png', '.svg':'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const filename = path.resolve(base, '.' + decodeURIComponent(url.pathname) + (url.pathname.endsWith('/') ? 'index.html' : ''));
  if (!filename.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
  try { const bytes = await fs.readFile(filename); res.setHeader('Content-Type', mime[path.extname(filename)] || 'application/octet-stream'); res.end(bytes); }
  catch { res.writeHead(404).end(); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: 'chrome' });
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForSelector('[data-add-cart]');
    await page.waitForSelector('#cupge-new-year');
    const snowBefore = await page.locator('#cupge-new-year canvas').evaluate(c => c.toDataURL());
    await page.waitForTimeout(180);
    assert.notEqual(await page.locator('#cupge-new-year canvas').evaluate(c => c.toDataURL()), snowBefore);
    assert.equal(await page.locator('.ny-bulb').first().evaluate(el => getComputedStyle(el).animationName), 'ny-glow');
    await page.evaluate(() => { window.originalOverlay = document.querySelector('#cupge-new-year'); });
    const baseline = await page.locator('.hero').boundingBox();
    for (const lang of ['ru', 'en', 'ka']) {
      await page.locator(`[data-lang="${lang}"]`).click();
      assert.equal(await page.evaluate(() => document.documentElement.lang), lang === 'ka' ? 'ka-GE' : lang);
      assert.equal(await page.evaluate(() => originalOverlay === document.querySelector('#cupge-new-year')), true);
      assert.equal(await page.locator('#cupge-new-year').count(), 1);
    }
    await page.goBack();
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    await page.locator('[data-add-cart]').first().click();
    await page.locator('[data-cart-open]').click();
    assert.equal(await page.locator('[data-cart-drawer]').evaluate(el => el.classList.contains('open')), true);
    await page.locator('[data-cart-close]').click();
    await page.locator('[data-order-form] input').first().fill('Seasonal test');
    assert.equal(await page.locator('[data-order-form] input').first().inputValue(), 'Seasonal test');
    await page.evaluate(() => scrollTo(0, 600));
    assert.equal(await page.locator('#cupge-new-year').evaluate(el => el.getBoundingClientRect().top), 0);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({path: path.join(base, 'tests/new-year-desktop.png')});
    await page.evaluate(() => CupgeNewYear.setEnabled(false));
    assert.equal(await page.locator('#cupge-new-year').count(), 0);
    assert.deepEqual(await page.locator('.hero').boundingBox(), baseline);
    await page.evaluate(() => CupgeNewYear.setEnabled(true));
    await page.addScriptTag({url: '/js/new-year.js'});
    assert.equal(await page.locator('#cupge-new-year').count(), 1);
    await page.setViewportSize({width: 390, height: 844});
    await page.screenshot({path: path.join(base, 'tests/new-year-mobile.png')});
    // Decoration must not add overflow beyond the pre-existing mobile layout.
    const decoratedWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    await page.evaluate(() => CupgeNewYear.setEnabled(false));
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), decoratedWidth);
    await page.evaluate(() => CupgeNewYear.setEnabled(true));
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.waitForTimeout(100);
    const still = await page.locator('#cupge-new-year canvas').evaluate(c => c.toDataURL());
    await page.waitForTimeout(150);
    assert.equal(await page.locator('#cupge-new-year canvas').evaluate(c => c.toDataURL()), still);
    assert.equal(await page.locator('.ny-bulb').first().evaluate(el => getComputedStyle(el).animationName), 'none');
    assert.deepEqual(errors, []);
    // Editing the one configuration constant must create no overlay at all.
    await page.route('**/js/new-year.js*', async route => {
      const source = await fs.readFile(path.join(base, 'js/new-year.js'), 'utf8');
      await route.fulfill({contentType:'text/javascript',body:source.replace('window.NEW_YEAR_EFFECTS_ENABLED = true;', 'window.NEW_YEAR_EFFECTS_ENABLED = false;')});
    });
    await page.reload();
    assert.equal(await page.locator('#cupge-new-year').count(), 0);
    console.log('PASS: languages, history, singleton, cart, form input, scroll, layout, mobile, reduced motion, disabled config; no JS errors.');
  } finally { await browser?.close(); server.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; server.close(); });
