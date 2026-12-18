/* Change this single value to false to remove all seasonal decoration. */
window.NEW_YEAR_EFFECTS_ENABLED = true;

(() => {
  "use strict";
  // Re-including the script must never create another overlay or animation loop.
  if (window.CupgeNewYear) return;
  let root, canvas, ctx, frame = 0, last = 0, width = 0, height = 0;
  let flakes = [], stars = [];
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 680px)");
  const sprites = [];
  const ns = "http://www.w3.org/2000/svg";
  function crystal() {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 72;
    const c = tile.getContext("2d");
    c.translate(36, 36);
    c.strokeStyle = "#e8f6ff";
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.shadowColor = "#a8dfff";
    c.shadowBlur = 1;
    for (let a = 0; a < 6; a++) {
      c.rotate(Math.PI / 3);
      c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -29);
      for (const y of [-13, -22]) {
        c.moveTo(0, y); c.lineTo(-7, y + 5);
        c.moveTo(0, y); c.lineTo(7, y + 5);
      }
      c.stroke();
    }
    return tile;
  }
  function garland() {
    const svg = document.createElementNS(ns, "svg");
    svg.classList.add("ny-garland");
    const viewport = document.documentElement.clientWidth;
    const spacing = mobile.matches ? 37 : 30;
    const span = Math.min(1440, Math.round(viewport / spacing) * 30);
    svg.setAttribute("viewBox", `0 0 ${span} 19`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.innerHTML = `<defs><radialGradient id="ny-light">
      <stop stop-color="white"/><stop offset=".15" stop-color="#8deaff"/>
      <stop offset=".36" stop-color="#008aff" stop-opacity=".72"/>
      <stop offset="1" stop-color="#004bff" stop-opacity="0"/>
    </radialGradient></defs>`;
    const logo = document.querySelector(".site-header .brand").getBoundingClientRect();
    const cart = document.querySelector("[data-cart-open]").getBoundingClientRect();
    const scale = span / viewport;
    const left = logo.left * scale;
    const right = cart.right * scale;
    function wireY(x) {
      if (mobile.matches) {
        const edge = Math.min(x, span - x) / span;
        const side = edge < .26;
        const u = side ? edge / .26 : (edge - .26) / .48;
        const sag = Math.min(47, viewport * .075);
        return 4 + (side ? sag * .53 : sag) * 4 * u * (1 - u);
      }
      const start = left / scale > 38 ? left : 0;
      const end = (span - right) / scale > 38 ? right : span;
      const waves = Math.max(1, Math.round((end - start) / 120));
      const t = ((x - start) * waves / (end - start)) % 1;
      const margin = x < left ? left : x > right ? span - right : 0;
      const depth = Math.min(61, Math.max(0, margin / scale - 38) * .23);
      if (depth > 0) {
        const u = (x < left ? x : span - x) / margin;
        return 4 + 4 * depth * u * (1 - u);
      }
      return 4 + 30 * t * (1 - t);
    }
    let d = "M0 4";
    for (let x = 5; x <= span; x += 5) d += ` L${x} ${wireY(x)}`;
    const wire = document.createElementNS(ns, "path");
    wire.classList.add("ny-wire"); wire.setAttribute("d", d); svg.append(wire);
    for (let x = 15, i = 0; x < span; x += 30, i++) {
      const bulb = document.createElementNS(ns, "ellipse");
      bulb.classList.add("ny-bulb");
      bulb.setAttribute("cx", x); bulb.setAttribute("cy", wireY(x) + 3);
      bulb.setAttribute("rx", "3"); bulb.setAttribute("ry", "3.9");
      bulb.style.setProperty("--ny-delay", `${-(i * 1.62 % 3.6)}s`);
      const halo = bulb.cloneNode();
      halo.setAttribute("class", "ny-halo");
      halo.setAttribute("rx", 18);
      halo.setAttribute("ry", 21);
      halo.setAttribute("fill", "url(#ny-light)");
      svg.append(halo, bulb);
    }
    return svg;
  }
  function clearControls() {
    const edge = innerHeight - Math.min(160, innerHeight * .3);
    const controls = document.querySelectorAll("main :is(a,button,input,textarea,video),footer :is(a,button)");
    root.classList.toggle("ny-clear", Array.from(controls).some(el => {
      const box = el.getBoundingClientRect();
      return box.bottom > edge && box.top < innerHeight &&
        (box.left < 160 || box.right > innerWidth - 160);
    }));
  }

  function resize() {
    clearControls();
    if (width && width !== innerWidth) root.querySelector(".ny-garland").replaceWith(garland());
    // Mobile browser controls change innerHeight repeatedly during a swipe.
    const nextHeight = canvas.clientHeight;
    if (width === innerWidth && height === nextHeight && flakes.length) return;
    width = innerWidth; height = nextHeight;
    const ratio = Math.min(devicePixelRatio || 1, mobile.matches ? 1.25 : 1.5);
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const count = mobile.matches ? 48 : Math.min(190, Math.round(width * height / 6500));
    flakes = Array.from({length: count}, (_, i) => ({
      x: Math.random() * width, y: Math.random() * height,
      size: i % 7 === 0 ? 19 + Math.random() * 15 : 1 + Math.random() * 3,
      speed: 14 + Math.random() * 37,
      alpha: i % 7 === 0 ? .67 + Math.random() * .28 : .25 + Math.random() * .6,
      rotation: Math.random() * 6, spin: (Math.random() - .5) * .5,
      phase: Math.random() * Math.PI * 2, crystal: i % 7 === 0, soft: i % 4 === 0
    }));
    stars = Array.from({length: mobile.matches ? 8 : 20}, () => ({x: Math.random() * width, y: Math.random() * height}));
    if (motion.matches) paint(0, 0);
  }
  function paint(dt, time) {
    ctx.clearRect(0, 0, width, height);
    for (const f of flakes) {
      f.y += f.speed * dt;
      f.x += Math.sin(time * .00035 + f.phase) * dt * 9;
      f.rotation += f.spin * dt;
      if (f.y > height + 30) { f.y = -30; f.x = Math.random() * width; }
      if (f.x < -30) f.x = width + 20;
      if (f.x > width + 30) f.x = -20;
      ctx.globalAlpha = f.alpha;
      if (f.crystal) {
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.rotation);
        ctx.drawImage(sprites[0], -f.size / 2, -f.size / 2, f.size, f.size); ctx.restore();
      } else {
        ctx.drawImage(sprites[f.soft ? 2 : 1], f.x, f.y, f.size * 3, f.size * 3);
      }
    }
    ctx.globalAlpha = .45; ctx.fillStyle = "#e6f5ff";
    for (const s of stars) ctx.fillRect(s.x, s.y, 1, 1);
    ctx.globalAlpha = 1;
  }
  function tick(time) {
    frame = requestAnimationFrame(tick);
    if (time - last < 1000 / 30) return;
    paint(last ? Math.min((time - last) / 1000, .1) : 0, time);
    last = time;
  }
  function sync() {
    cancelAnimationFrame(frame); frame = 0; last = 0;
    root.classList.toggle("ny-paused", document.hidden || motion.matches);
    if (document.hidden) return;
    if (motion.matches) paint(0, 0);
    else frame = requestAnimationFrame(tick);
  }
  function start() {
    if (root || !window.NEW_YEAR_EFFECTS_ENABLED) return;
    root = document.createElement("div"); root.id = "cupge-new-year";
    root.setAttribute("aria-hidden", "true"); root.setAttribute("inert", "");
    canvas = document.createElement("canvas"); ctx = canvas.getContext("2d");
    if (!ctx) { root = null; return; }
    if (!sprites.length) {
      sprites.push(crystal());
      for (const soft of [false, true]) {
        const tile = document.createElement("canvas"); tile.width = tile.height = 24;
        const c = tile.getContext("2d"); const g = c.createRadialGradient(12, 12, 0, 12, 12, 12);
        g.addColorStop(0, "#fff"); g.addColorStop(soft ? .15 : .4, "#e3f4ff"); g.addColorStop(1, "#e3f4ff00");
        c.fillStyle = g; c.fillRect(0, 0, 24, 24); sprites.push(tile);
      }
    }
    root.append(canvas, garland());
    const bottom = document.createElement("div");
    bottom.className = "ny-bottom";
    root.append(bottom);
    for (const cls of ["ny-branch", "ny-branch ny-branch-right", "ny-gift", "ny-gift ny-small", "ny-baubles", "ny-drifts"]) {
      const art = document.createElement("div");
      art.className = `ny-art ${cls}`;
      (cls.startsWith("ny-branch") ? root : bottom).append(art);
      if (cls === "ny-drifts") {
        for (let i = 0; i < 4; i++) art.append(document.createElement("span"));
      }
    }
    document.body.append(root);
    addEventListener("resize", resize);
    addEventListener("scroll", clearControls, {passive:true});
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    resize(); sync();
  }
  function stop() {
    cancelAnimationFrame(frame); frame = 0;
    removeEventListener("resize", resize);
    removeEventListener("scroll", clearControls);
    document.removeEventListener("visibilitychange", sync);
    motion.removeEventListener("change", sync);
    root?.remove(); root = canvas = ctx = null; flakes = []; stars = [];
  }
  window.CupgeNewYear = {
    setEnabled(enabled) { window.NEW_YEAR_EFFECTS_ENABLED = Boolean(enabled); enabled ? start() : stop(); },
    destroy: stop
  };
  start();
})();
