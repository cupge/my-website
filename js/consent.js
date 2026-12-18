(() => {
  const key = "cupge-consent-v1";
  const copy = {
    ka: ["ქუქი-ფაილების პარამეტრები", "არასავალდებულო ქუქიები: ანალიტიკა (Google) და რეკლამა (Meta).", "დათანხმება", "უარყოფა"],
    ru: ["Настройки cookies", "Необязательные cookies нужны для аналитики Google и рекламы Meta.", "Принять", "Отклонить"],
    en: ["Cookie settings", "Optional cookies are used for Google analytics and Meta advertising.", "Accept", "Decline"]
  };
  const panel = document.createElement("section");
  panel.id = "cookie-choice";
  panel.innerHTML = '<p></p><button type="button" class="button button-primary"></button><button type="button" class="button button-secondary"></button>';
  const [description, yes, no] = panel.children;
  const settings = document.createElement("a");
  settings.href = "#cookie-choice";
  settings.setAttribute("aria-controls", panel.id);
  settings.id = "cookie-settings";
  const css = document.createElement("style");
  css.textContent = `
    #cookie-choice { position:fixed;z-index:30;bottom:calc(10px + env(safe-area-inset-bottom,0px));left:0;right:0;margin:auto;
      width:min(780px,100% - 24px - env(safe-area-inset-left,0px) - env(safe-area-inset-right,0px));
      max-height:55vh;max-height:55dvh;overflow:auto;background:#171c20;border:1px solid #95763c;border-radius:8px;box-shadow:var(--shadow);padding:12px }
    #cookie-choice:not([hidden]) { display:grid;align-items:center;gap:10px;grid-template-columns:1fr auto auto }
    #cookie-choice[hidden], body:has(.cart-drawer.open,.order-modal.open) #cookie-choice { display:none }
    #cookie-choice p { margin:0;font-size:14px;line-height:1.45 }
    #cookie-choice button { font-size:14px;min-height:42px;min-width:0;padding:8px 14px }
    .site-footer #cookie-settings { grid-column:1/-1;justify-self:end;color:var(--muted);font-size:14px;padding:6px 0;text-decoration:underline }
    @media(max-width:600px) and (orientation:portrait), (max-width:480px) {
      #cookie-choice:not([hidden]) { grid-template-columns:1fr 1fr;gap:8px }
      #cookie-choice p { grid-column:1/-1 }
      #cookie-choice button { padding-inline:4px }
    }
  `;
  document.head.append(css);
  document.querySelector(".site-footer").append(settings);
  document.body.append(panel);
  function translate() {
    [settings.textContent, description.textContent, yes.textContent, no.textContent] = copy[getCurrentLang()] || copy.ka;
  }
  translate();
  window.addEventListener("cupge:language-changed", translate);
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  panel.hidden = choice === "yes" || choice === "no";
  settings.onclick = event => {
    event.preventDefault();
    panel.hidden = false;
    yes.focus({preventScroll:true});
  };
  function choose(value) {
    const revoke = choice === "yes" && value !== "yes";
    choice = value;
    panel.hidden = true;
    try { localStorage.setItem(key, value); } catch {}
    if (revoke) {
      for (const part of document.cookie.split(";")) {
        const name = part.trim().split("=")[0];
        if (/^(_ga(_.*)?|_gid|_fbp|_fbc)$/.test(name)) {
          for (const domain of ["", ";domain=cupge.com"]) document.cookie = name + "=;Max-Age=0;path=/" + domain;
        }
      }
      location.reload();
    } else if (value === "yes") start();
  }
  yes.onclick = () => choose("yes");
  no.onclick = () => choose("no");
  window.addEventListener("storage", e => {
    if (e.key === key && e.newValue !== choice) location.reload();
  });
  let started = false;
  function start() {
    if (started || choice !== "yes") return;
    started = true;
    const layer = window.dataLayer = window.dataLayer || [];
    window.cupgeQueue = [];
    const tag = document.createElement("script");
    tag.async = true;
    tag.src = "https://www.googletagmanager.com/gtm.js?id=GTM-KSD2JKCQ";
    layer.push({"gtm.start":Date.now(),event:"gtm.js"});
    document.head.append(tag);
    const send = (event, channel = "", product = "") => {
      if (choice !== "yes") return;
      const hit = {event, site_language:getCurrentLang(), channel, product};
      if (window.cupgeSend) window.cupgeSend(hit);
      else window.cupgeQueue.push(hit);
    };
    send("page_view");
    window.addEventListener("cupge:language-changed", () => send("language_change"));
    const mode = id => id.startsWith("retail-") ? "retail" : "box";
    const seen = new Set();
    function productEvent(name, id) {
      if (cachedProducts.some(p => p.id === id.replace(/^retail-/, ""))) send(name, mode(id), id);
    }
    document.addEventListener("click", e => {
      const link = e.target.closest("a");
      if (link?.protocol === "tel:") send("contact_phone");
      if (link?.protocol === "mailto:") send("contact_email");
      const id = e.target.closest("[data-add-cart]")?.dataset.addCart;
      if (id && getCart().some(i => i.productId === id)) productEvent("add_to_cart", id);
    });
    window.addEventListener("cupge:lead", e => {
      const types = new Set(e.detail.map(i => mode(i.productId)));
      send("generate_lead", types.size > 1 ? "mixed" : [...types][0] || "info");
    });
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.5 || !entry.isIntersecting || document.querySelector(".cart-drawer.open")) continue;
        const id = entry.target.querySelector("[data-add-cart]")?.dataset.addCart;
        if (id && !seen.has(id)) {
          seen.add(id);
          productEvent("view_item", id);
        }
      }
    }, { threshold: 0.5 });
    const observe = () => {
      observer.disconnect();
      document.querySelectorAll(".product-card").forEach(card => observer.observe(card));
    };
    new MutationObserver(observe).observe(document.querySelector("#catalog"), {childList:true,subtree:true});
    observe();
  }
  if (choice === "yes") start();
})();
