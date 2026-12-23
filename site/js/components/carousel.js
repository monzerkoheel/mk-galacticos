/**
 * site/js/components/carousel.js — the home hero slider.
 * Autoplay (pauses on hover / focus / hidden tab, off for reduced-motion),
 * clickable dots, swipe on touch screens, works the same in Arabic (RTL).
 */

export function createCarousel(root, { interval = 6000 } = {}) {
  const slides = [...root.querySelectorAll(".hero__slide")];
  const dots = [...root.querySelectorAll(".hero__dot")];
  if (!slides.length) return;

  let index = 0;
  let timer = null;
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const go = (i) => {
    index = (i + slides.length) % slides.length;
    slides.forEach((s, k) => s.classList.toggle("is-active", k === index));
    dots.forEach((d, k) => {
      d.classList.toggle("is-active", k === index);
      d.setAttribute("aria-current", k === index ? "true" : "false");
    });
  };
  const stop = () => {
    clearInterval(timer);
    timer = null;
  };
  const start = () => {
    stop();
    if (reduceMotion || slides.length < 2) return;
    timer = setInterval(() => go(index + 1), interval);
  };

  dots.forEach((d, k) =>
    d.addEventListener("click", () => {
      go(k);
      start();
    })
  );

  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", start);
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", start);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));

  let startX = null;
  root.addEventListener("touchstart", (e) => (startX = e.touches[0].clientX), { passive: true });
  root.addEventListener("touchend", (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    startX = null;
    if (Math.abs(dx) < 50) return;
    const rtl = document.documentElement.dir === "rtl";
    const forward = rtl ? dx > 0 : dx < 0;
    go(index + (forward ? 1 : -1));
    start();
  });

  go(0);
  start();
}
