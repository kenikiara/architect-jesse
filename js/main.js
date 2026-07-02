/* THE DRAWING SET — animation engine
   GSAP 3.13 + ScrollTrigger + SplitText + Lenis */
gsap.registerPlugin(ScrollTrigger, SplitText);

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── Smooth scroll ── */
let lenis = null;
if (!reduceMotion) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* Anchor links through Lenis */
document.querySelectorAll('a[href^="#"]').forEach((a) => {
  a.addEventListener("click", (e) => {
    const target = document.querySelector(a.getAttribute("href"));
    if (!target) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    else target.scrollIntoView();
  });
});

/* ── Custom cursor ── */
(() => {
  const cursor = document.getElementById("cursor");
  if (!cursor || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const label = cursor.querySelector(".cursor-label");
  const setX = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3" });
  const setY = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3" });
  window.addEventListener("mousemove", (e) => { setX(e.clientX); setY(e.clientY); });
  document.querySelectorAll("[data-cursor]").forEach((el) => {
    el.addEventListener("mouseenter", () => { cursor.classList.add("is-active"); label.textContent = el.dataset.cursor; });
    el.addEventListener("mouseleave", () => { cursor.classList.remove("is-active"); label.textContent = ""; });
  });
})();

/* ── Everything below needs final font metrics (SplitText) and image sizes
      (ScrollTrigger positions), so wait for fonts + full load. ── */
const loaded = new Promise((resolve) => {
  if (document.readyState === "complete") resolve();
  else window.addEventListener("load", resolve);
});
Promise.all([document.fonts.ready, loaded]).then(() => {

/* ── Preloader → hero intro ── */
(() => {
  const pctEl = document.getElementById("loaderPct");
  const counter = { v: 0 };
  const heroSplits = [
    new SplitText("#split-jesse", { type: "chars" }),
    new SplitText("#split-karanga", { type: "chars" }),
  ];
  const heroChars = heroSplits.flatMap((s) => s.chars);
  gsap.set(heroChars, { yPercent: 110 });
  gsap.set("#heroPortrait", { clipPath: "inset(0 100% 0 0 round 99px)" });
  gsap.set(".titleblock div, .hero-coords, .hero-role, .hero-scroll", { autoAlpha: 0, y: 20 });

  const intro = gsap.timeline({ defaults: { ease: "power3.out" } });

  intro
    .to(counter, {
      v: 100, duration: reduceMotion ? 0.1 : 1.6, ease: "power2.inOut",
      onUpdate: () => (pctEl.textContent = String(Math.round(counter.v)).padStart(3, "0")),
    })
    .to(".loader-bar-fill", { scaleX: 1, duration: reduceMotion ? 0.1 : 1.6, ease: "power2.inOut" }, "<")
    .to(".loader-center, .loader-corner", { autoAlpha: 0, y: -30, duration: 0.5, stagger: 0.04 })
    .to("#loader", {
      yPercent: -100, duration: 0.9, ease: "power4.inOut",
      onComplete: () => document.getElementById("loader").remove(),
    })
    /* hero build-up */
    .to(heroChars, { yPercent: 0, duration: 1.1, ease: "power4.out", stagger: 0.035 }, "-=0.35")
    .to("#heroPortrait", { clipPath: "inset(0 0% 0 0 round 99px)", duration: 1.2, ease: "power4.inOut" }, "-=0.9")
    .to(".hero-coords, .hero-role, .hero-scroll", { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08 }, "-=0.6")
    .to(".titleblock div", { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.06 }, "-=0.5")
    .add(() => ScrollTrigger.refresh());
})();

/* ── Hero parallax out ── */
gsap.to(".hero-title", {
  yPercent: -12, autoAlpha: 0.25, ease: "none",
  scrollTrigger: { trigger: ".hero", start: "bottom 90%", end: "bottom 30%", scrub: true },
});

/* ── Marquee: endless drift + scroll-velocity kick ── */
(() => {
  const track = document.getElementById("marqueeTrack");
  const loop = gsap.to(track, { xPercent: -50, ease: "none", duration: 22, repeat: -1 });
  ScrollTrigger.create({
    trigger: "body", start: 0, end: "max",
    onUpdate: (self) => {
      const boost = gsap.utils.clamp(0.5, 4, Math.abs(self.getVelocity() / 400));
      gsap.to(loop, { timeScale: self.direction * boost, duration: 0.4, overwrite: true });
    },
  });
})();

/* ── Image mask reveals + inner parallax ── */
document.querySelectorAll(".reveal-img").forEach((fig) => {
  const img = fig.querySelector("img");
  gsap.fromTo(fig, { clipPath: "inset(100% 0 0 0)" }, {
    clipPath: "inset(0% 0 0 0)", duration: 1.2, ease: "power4.inOut",
    scrollTrigger: { trigger: fig, start: "top 82%" },
  });
  gsap.fromTo(img, { yPercent: -8, scale: 1.2 }, {
    yPercent: 8, scale: 1.2, ease: "none",
    scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true },
  });
});

/* ── Profile statement: line-by-line rise ── */
(() => {
  const split = new SplitText("#statement", { type: "lines", linesClass: "st-line-inner" });
  split.lines.forEach((line) => {
    const wrap = document.createElement("span");
    wrap.className = "st-line";
    line.parentNode.insertBefore(wrap, line);
    wrap.appendChild(line);
  });
  gsap.from(split.lines, {
    yPercent: 110, duration: 1, ease: "power4.out", stagger: 0.09,
    scrollTrigger: { trigger: "#statement", start: "top 78%" },
  });
})();

/* ── Stats counters ── */
document.querySelectorAll(".stat-num[data-count]").forEach((el) => {
  const end = parseFloat(el.dataset.count);
  const decimals = parseInt(el.dataset.decimals || "0", 10);
  const obj = { v: 0 };
  ScrollTrigger.create({
    trigger: el, start: "top 85%", once: true,
    onEnter: () =>
      gsap.to(obj, {
        v: end, duration: 1.8, ease: "power2.out",
        onUpdate: () => (el.textContent = obj.v.toFixed(decimals) + (decimals ? "" : "+")),
      }),
  });
});

/* ── Services rows: draw in + floating hover image ── */
ScrollTrigger.batch(".svc", {
  start: "top 88%",
  onEnter: (rows) => gsap.fromTo(rows, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.1, overwrite: true }),
});
(() => {
  const float = document.getElementById("svcFloat");
  if (!float || !window.matchMedia("(hover: hover)").matches) return;
  const img = float.querySelector("img");
  const fx = gsap.quickTo(float, "x", { duration: 0.5, ease: "power3" });
  const fy = gsap.quickTo(float, "y", { duration: 0.5, ease: "power3" });
  document.querySelectorAll(".svc").forEach((row) => {
    row.addEventListener("mouseenter", () => { img.src = row.dataset.img; gsap.to(float, { autoAlpha: 1, scale: 1, duration: 0.3 }); });
    row.addEventListener("mouseleave", () => gsap.to(float, { autoAlpha: 0, scale: 0.9, duration: 0.3 }));
    row.addEventListener("mousemove", (e) => { fx(e.clientX + 30); fy(e.clientY - 100); });
  });
})();

/* ── Works: pinned horizontal set (desktop) / stacked (mobile) ── */
const mm = gsap.matchMedia();
mm.add("(min-width: 900px)", () => {
  const track = document.getElementById("worksTrack");
  const pin = document.getElementById("worksPin");
  const counterEl = document.getElementById("worksCounter");
  const cards = gsap.utils.toArray(".wcard:not(.wcard--end)");
  const getDist = () => track.scrollWidth - window.innerWidth;

  const scrollTween = gsap.to(track, {
    x: () => -getDist(), ease: "none",
    scrollTrigger: {
      trigger: "#works", pin: pin, start: "top top",
      end: () => "+=" + getDist(),
      scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
      onUpdate: (self) => {
        const idx = Math.min(cards.length, Math.max(1, Math.round(self.progress * (cards.length - 1)) + 1));
        counterEl.textContent = String(idx).padStart(2, "0") + " / " + String(cards.length).padStart(2, "0");
        gsap.set("#worksProgress", { scaleX: self.progress });
      },
    },
  });

  /* per-card image parallax inside the horizontal container */
  cards.forEach((card) => {
    gsap.fromTo(card.querySelector(".wcard-fig img"), { xPercent: -6 }, {
      xPercent: 6, ease: "none",
      scrollTrigger: { trigger: card, containerAnimation: scrollTween, start: "left right", end: "right left", scrub: true },
    });
  });
});
mm.add("(max-width: 899px)", () => {
  ScrollTrigger.batch(".wcard", {
    start: "top 88%",
    onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.12, overwrite: true }),
  });
});

/* ── Ledger rows ── */
ScrollTrigger.batch(".ledger-row", {
  start: "top 92%",
  onEnter: (rows) => gsap.fromTo(rows, { autoAlpha: 0, x: -30 }, { autoAlpha: 1, x: 0, duration: 0.7, ease: "power3.out", stagger: 0.06, overwrite: true }),
});

/* ── Timeline line scrub + items ── */
gsap.to("#timelineLine", {
  scaleY: 1, ease: "none",
  scrollTrigger: { trigger: ".timeline", start: "top 75%", end: "bottom 60%", scrub: true },
});
ScrollTrigger.batch(".tl-item", {
  start: "top 85%",
  onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.15, overwrite: true }),
});

/* ── Contact title ── */
(() => {
  const split = new SplitText(".contact-title .ct-line", { type: "chars" });
  gsap.from(split.chars, {
    yPercent: 110, duration: 1, ease: "power4.out", stagger: 0.03,
    scrollTrigger: { trigger: ".contact-title", start: "top 80%" },
  });
})();
ScrollTrigger.batch(".contact-card", {
  start: "top 90%",
  onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.08, overwrite: true }),
});

}); /* end fonts+load gate */
