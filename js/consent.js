(() => {
  const key = "cupge-consent-v1";
  const copy = {
    ka: ["ქუქიების პარამეტრები", "ვიყენებთ არასავალდებულო ქუქიებს ანალიტიკისთვის (Google) და რეკლამისთვის (Meta).", "დათანხმება", "უარყოფა"],
    ru: ["Настройки cookies", "Необязательные cookies нужны для аналитики Google и рекламы Meta.", "Принять", "Отклонить"],
    en: ["Cookie settings", "Optional cookies are used for Google analytics and Meta advertising.", "Accept", "Decline"]
  };
  const panel = document.createElement("section");
  panel.id = "cookie-choice";
  panel.innerHTML = '<p></p><button type="button" class="button button-primary"></button><button type="button" class="button button-secondary"></button>';
  const [description, yes, no] = panel.children;
  const settings = document.createElement("button");
  settings.type = "button";
  settings.id = "cookie-settings";
  const css = document.createElement("style");
  css.textContent = `
    #cookie-choice:not([hidden]) { display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:12px 16px;background:#171c20;border-bottom:1px solid var(--line) }
    #cookie-choice p { margin:0;font-size:14px;line-height:1.45 }
    #cookie-choice button { font-size:14px;min-height:42px;min-width:0;padding:8px 14px }
    #cookie-settings { background:none;color:var(--muted);font:inherit;font-size:14px;border:0;padding:4px;cursor:pointer;text-decoration:underline }
    @media(max-width:600px){#cookie-choice button{flex:1;padding-inline:4px}}
  `;
  document.head.append(css);
  document.querySelector(".site-footer nav").append(settings);
  document.querySelector("main").prepend(panel);
  function translate() {
    [settings.textContent, description.textContent, yes.textContent, no.textContent] = copy[getCurrentLang()] || copy.ka;
  }
  translate();
  window.addEventListener("cupge:language-changed", translate);
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  panel.hidden = choice === "yes" || choice === "no";
  settings.onclick = () => {
    panel.hidden = false;
    panel.scrollIntoView({ block: "center" });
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
