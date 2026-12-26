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
