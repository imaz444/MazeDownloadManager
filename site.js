// On the long pages only the M shows at first: scrolling draws the arrow out of it, down to the
// download button. The short pages' arrow draws itself once, to the button beside it. With
// reduced motion, or without scripts, the arrow is there whole.
(() => {
  const spine = document.querySelector(".spine");
  if (!spine || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const fill = spine.querySelector(".fill"), tip = spine.querySelector(".tip");
  const scrolls = "scroll" in spine.dataset; // the long pages: drawn by scrolling
  let queued = false, drop = 0;
  const tipFull = tip.getBoundingClientRect().width || 40;

  function draw() {
    queued = false;
    const box = spine.getBoundingClientRect(), vh = innerHeight;
    // The tip rests in the lower part of the screen; the last stretch brings it to the button.
    const max = document.documentElement.scrollHeight - vh;
    const left = max - scrollY;
    const rest = vh * 0.8;
    if (scrolls) drop = Math.min(1, scrollY / (vh * 0.5));
    const y = Math.min(box.height, Math.max(0, rest - box.top) * drop);
    const end = left < vh * 0.5 ? box.height - (box.height - y) * (left / (vh * 0.5)) : y;
    const h = Math.min(box.height, end);
    fill.style.transform = `scaleY(${h / box.height})`;
    tip.style.transform = `translateY(${h}px) scale(${Math.min(1, h / tipFull)})`;
  }
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  new ResizeObserver(ask).observe(document.body);
  if (scrolls) return draw();
  // Once, on arrival: the arrow comes out of the M.
  const t0 = performance.now();
  (function out(t) {
    const k = Math.min(1, Math.max(0, (t - t0 - 200) / 1000));
    drop = 1 - Math.pow(1 - k, 4);
    draw();
    if (k < 1) requestAnimationFrame(out);
  })(t0);
})();

// Back to the top: the logo, past the first screen. It turns over so its arrow points up.
(() => {
  const up = document.createElement("button");
  up.className = "up";
  up.type = "button";
  up.setAttribute("aria-label", "Back to top");
  up.title = "Back to top";
  up.innerHTML = '<svg viewBox="50 60 220 220" aria-hidden="true"><path stroke="#fff" d="M80 206V87l80 75 80-75v119"/><path stroke="#57cc5a" d="M160 177v76m-30-31l30 31 31-31"/></svg>';
  up.onclick = () => {
    scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    up.blur();
  };
  const show = () => up.classList.toggle("on", scrollY > innerHeight * 0.8);
  document.body.append(up);
  addEventListener("scroll", show, { passive: true });
  show();
})();

// Features page: a link to one feature opens its card; the bar marks the group on the screen.
(() => {
  const bar = document.querySelector(".groups");
  if (!bar) return;
  const go = () => {
    const f = location.hash && document.getElementById(location.hash.slice(1));
    if (f && f.matches("details")) { f.open = true; f.scrollIntoView(); }
  };
  addEventListener("hashchange", go);
  go();
  // An opened card moves to a line of its own: keep it in sight.
  for (const f of document.querySelectorAll(".f"))
    f.firstElementChild.addEventListener("click", () => requestAnimationFrame(() => {
      const top = f.getBoundingClientRect().top;
      if (top < bar.offsetHeight || top > innerHeight * 0.6) f.scrollIntoView();
    }));
  const links = [...bar.querySelectorAll("a")];
  const groups = links.map((a) => document.querySelector(a.hash));
  let was = -1;
  const mark = () => {
    let at = -1;
    groups.forEach((g, i) => { if (g.getBoundingClientRect().top < innerHeight * 0.4) at = i; });
    links.forEach((a, i) => i === at ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
    // On a phone the bar is wider than the screen.
    if (at !== was && at >= 0) links[at].parentNode.scrollTo({ left: links[at].offsetLeft - innerWidth / 3 });
    was = at;
  };
  addEventListener("scroll", mark, { passive: true });
  mark();
})();

// Films: only the one nearest the middle of the screen plays, unless the visitor paused it. None
// starts by itself with reduced motion or a data saver; without scripts they have the browser's buttons.
(() => {
  const films = [...document.querySelectorAll(".film video")];
  if (!films.length) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches || navigator.connection?.saveData;
  const icon = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const PLAY = icon("M7 4l13 8-13 8z"), PAUSE = icon("M6 4h4v16H6zM14 4h4v16h-4z"), SOUND = icon("M4 9v6h4l5 4V5L8 9zM15.5 8.500v7a4 4 0 0 0 0-7z");
  const FULL = icon("M4 4h6v2.5H6.5V10H4zM14 4h6v6h-2.5V6.5H14zM4 14h2.5v3.5H10V20H4zM17.5 14H20v6h-6v-2.5h3.5z");
  const held = new Set(calm ? films : []);
  for (const v of films) {
    v.controls = false;
    v.insertAdjacentHTML("afterend", `<i></i><div><button type="button"></button><button type="button" aria-label="Full screen">${FULL}</button><button type="button" class="hear"></button></div>`);
    const line = v.nextElementSibling, [go, full, hear] = line.nextElementSibling.children;
    const show = () => { go.innerHTML = v.paused ? PLAY : PAUSE; go.setAttribute("aria-label", v.paused ? "Play" : "Pause"); };
    const flip = () => {
      if (!v.paused) { held.add(v); return v.pause(); }
      held.delete(v);
      for (const o of films) if (o !== v) o.pause();
      v.play();
    };
    v.onplay = v.onpause = show;
    show();
    // Browsers start films silently. With sound, one starts at the beginning and plays once.
    const said = () => { hear.innerHTML = SOUND + (v.muted ? "Play with sound" : "Sound off"); v.loop = v.muted; };
    v.onvolumechange = said;
    said();
    v.onended = () => { v.muted = true; };
    hear.onclick = () => {
      if (!v.muted) { v.muted = true; return; }
      held.delete(v);
      for (const o of films) if (o !== v) { o.pause(); o.muted = true; }
      v.muted = false;
      v.currentTime = 0;
      v.play();
    };
    v.onclick = go.onclick = flip;
    full.onclick = () => v.requestFullscreen ? v.requestFullscreen() : v.webkitEnterFullscreen?.();
    v.ontimeupdate = () => { line.style.transform = `scaleX(${v.currentTime / v.duration || 0})`; };
  }
  let queued = false;
  const pick = () => {
    queued = false;
    if (document.fullscreenElement) return;
    const off = (v) => { const r = v.getBoundingClientRect(); return Math.abs(r.top + r.bottom - innerHeight); };
    const seen = (v) => { const r = v.getBoundingClientRect(); return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) > r.height / 2; };
    const on = films.filter(seen).sort((a, b) => off(a) - off(b))[0];
    for (const v of films) {
      if (v !== on) { v.pause(); v.muted = true; }
      else if (v.paused && !held.has(v)) v.play().catch(() => {});
    }
  };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(pick); } };
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  addEventListener("load", ask);
  ask();
})();

// The guide's first page: a box that leaves only the lines with all the words typed.
(() => {
  const list = document.querySelector(".guide main:not(.with-toc) article");
  if (!list || !/\/guide\/(index\.html)?$/.test(location.pathname)) return;
  const box = document.createElement("label");
  box.className = "find";
  box.innerHTML = 'Find in the guide<input type="search" autocomplete="off">';
  const none = document.createElement("p");
  none.setAttribute("role", "status");
  list.prepend(box, none);
  const lines = [...list.querySelectorAll("li")], rest = [...list.children].filter((e) => e !== box && e !== none);
  box.firstElementChild.oninput = (e) => {
    const words = e.target.value.toLowerCase().split(/\s+/).filter(Boolean);
    const fits = (el) => { const t = el.textContent.toLowerCase(); return words.every((w) => t.includes(w)); };
    // A line with lines of its own stays while one of them fits.
    for (const l of lines) l.hidden = !!words.length && !fits(l) && ![...l.querySelectorAll("li")].some(fits);
    for (const r of rest) r.hidden = !!words.length && !(r.matches("ul") && r.querySelector("li:not([hidden])"));
    none.textContent = words.length && !lines.some((l) => !l.hidden) ? "Nothing in the guide has these words." : "";
  };
})();
