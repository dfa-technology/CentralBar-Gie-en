import "@fontsource/belleza/400.css";
import "@fontsource/bodoni-moda/400-italic.css";
import "./styles/main.css";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { hours, fmt } from "./content.js";

gsap.registerPlugin(ScrollTrigger);
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = window.matchMedia("(max-width: 760px)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- Öffnungsstatus live (Zeitzone Berlin) ---------- */
function openText() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const h = parseInt(get("hour"), 10) + parseInt(get("minute"), 10) / 60;
  const y = hours[(wd + 6) % 7];
  if (h < y.close - 24) return `Jetzt geöffnet bis ${fmt(y.close)} Uhr`;
  if (h >= hours[wd].open) return `Jetzt geöffnet bis ${fmt(hours[wd].close)} Uhr`;
  return `Heute ab ${fmt(hours[wd].open)} Uhr geöffnet`;
}
$$("[data-open-status]").forEach((el) => (el.textContent = openText()));

/* ---------- Videos ---------- */
let videosPaused = reduce || sessionStorage.getItem("cb-videos") === "off";
const srcOf = (v) => (small && v.dataset.srcMobile ? v.dataset.srcMobile : v.dataset.src);
function ensureSrc(v) { if (!v.getAttribute("src")) { v.src = srcOf(v); v.load(); } }
function tryPlay(v) { if (videosPaused) return; ensureSrc(v); v.play().catch(() => {}); }
$$("video[data-src]").forEach((v) => {
  v.muted = true;
  if (small && v.dataset.posterMobile) v.poster = v.dataset.posterMobile;
});
// Normale Videos: nur abspielen, wenn sichtbar. Geschichte-Videos steuert die Szene.
const io = new IntersectionObserver((entries) => entries.forEach((en) => {
  en.target._visible = en.isIntersecting;
  en.isIntersecting ? tryPlay(en.target) : en.target.pause();
}), { rootMargin: "150px" });
$$("video[data-src]:not([data-story-video])").forEach((v) => io.observe(v));

const toggle = $("[data-vtoggle]");
function syncToggle() {
  if (!toggle) return;
  toggle.setAttribute("aria-pressed", String(videosPaused));
  toggle.setAttribute("aria-label", videosPaused ? "Videos abspielen" : "Videos pausieren");
}
syncToggle();
toggle?.addEventListener("click", () => {
  videosPaused = !videosPaused;
  sessionStorage.setItem("cb-videos", videosPaused ? "off" : "on");
  syncToggle();
  $$("video[data-src]").forEach((v) => {
    if (videosPaused) v.pause();
    else if (v._visible || v._active) tryPlay(v);
  });
});

/* ---------- Bewegung ---------- */
if (!reduce) {
  const lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // Anker-Links (z. B. „Geschichte überspringen“) weich scrollen
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const t = $(a.getAttribute("href"));
    if (t) { e.preventDefault(); lenis.scrollTo(t, { duration: 1.4 }); }
  }));

  const mark = $(".mark");
  const intro = $(".intro");

  /* Intro: Logo sitzt groß in der Mitte des Bilderstreifens und wandert beim Scrollen nach oben */
  if (intro && mark) {
    const center = $(".strip__center");
    const fromCenter = () => {
      const c = center.getBoundingClientRect();
      const m = mark.getBoundingClientRect();
      const s = gsap.getProperty(mark, "scale") || 1;
      const baseTop = m.top - (gsap.getProperty(mark, "y") || 0);
      return { y: c.top + window.scrollY - baseTop, scale: c.width / (m.width / s) };
    };
    gsap.timeline({
      scrollTrigger: { trigger: intro, start: "top top", end: "bottom top", scrub: 0.8, invalidateOnRefresh: true },
    })
      .fromTo(mark, { y: () => fromCenter().y, scale: () => fromCenter().scale }, { y: 0, scale: 1, ease: "none", immediateRender: true }, 0)
      .to(".strip__side--l", { xPercent: -40, autoAlpha: 0, ease: "none" }, 0)
      .to(".strip__side--r", { xPercent: 40, autoAlpha: 0, ease: "none" }, 0)
      .to([".intro__title", ".intro__cta"], { autoAlpha: 0, y: -30, ease: "none", duration: 0.4 }, 0)
      .to(".intro__bg", { yPercent: 20, ease: "none" }, 0);

    // Einstieg beim Laden
    gsap.timeline({ defaults: { ease: "expo.out" } })
      .from(".intro__bg", { autoAlpha: 0, scale: 1.08, duration: 1.8 })
      .from(mark, { autoAlpha: 0, duration: 1.2 }, 0.2)
      .from(".strip__side--l img", { autoAlpha: 0, x: 40, duration: 1.1, stagger: { each: 0.07, from: "end" } }, 0.35)
      .from(".strip__side--r img", { autoAlpha: 0, x: -40, duration: 1.1, stagger: 0.07 }, 0.35)
      .from([".intro__title", ".intro__cta"], { autoAlpha: 0, y: 16, duration: 1, stagger: 0.12 }, 0.8);
  }

  /* Geschichte: feste Bühne, Szenen blenden beim Scrollen ineinander */
  const story = $("[data-story]");
  if (story) {
    const scenes = $$(".story__scene", story);
    const vids = scenes.map((s) => s.querySelector("video"));
    let active = -1;
    const setActive = (i) => {
      if (i === active) return;
      active = i;
      vids.forEach((v, k) => {
        v._active = k === i;
        if (k === i) tryPlay(v);
        else if (k === i + 1) ensureSrc(v); // nächste Szene vorladen
        else v.pause();
      });
    };
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: story, start: "top top", end: "bottom bottom", scrub: 0.6,
        onUpdate: (st) => setActive(Math.min(scenes.length - 1, Math.round(st.progress * (scenes.length - 1)))),
        onToggle: (st) => { if (!st.isActive) vids.forEach((v) => v.pause()); else if (vids[active]) tryPlay(vids[active]); },
      },
    });
    scenes.forEach((s, i) => {
      const line = s.querySelector(".story__line");
      if (i > 0) tl.fromTo(s, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: "none" }, i - 0.5);
      tl.fromTo(line, { y: 30, autoAlpha: i === 0 ? 1 : 0 }, { y: -30, autoAlpha: 1, duration: 1, ease: "none" }, i - 0.5);
      if (i < scenes.length - 1) tl.to(line, { autoAlpha: 0, duration: 0.25, ease: "none" }, i + 0.25);
      tl.fromTo(s.querySelector("video"), { scale: 1.08 }, { scale: 1, duration: 1.5, ease: "none" }, i - 0.5);
    });
    tl.fromTo(".story__progress span", { scaleY: 0 }, { scaleY: 1, ease: "none", duration: tl.duration() }, 0);
    setActive(0);
  }

  /* Karte: schwebende Fotos mit unterschiedlicher Geschwindigkeit */
  $$(".fl").forEach((el) => {
    gsap.fromTo(el, { yPercent: 0 }, { yPercent: -parseFloat(el.dataset.speed) * 260, ease: "none",
      scrollTrigger: { trigger: ".menu-sec", start: "top bottom", end: "bottom top", scrub: true } });
  });
  $$("[data-fade]").forEach((el) => {
    gsap.from(el, { autoAlpha: 0, y: 40, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%", once: true } });
  });

  /* Reservierung: gerahmtes Bild öffnet sich auf volle Breite */
  const reserve = $("[data-reserve]");
  if (reserve) {
    gsap.fromTo(".reserve__frame", { clipPath: "inset(18% 14% 18% 14%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none",
      scrollTrigger: { trigger: reserve, start: "top 70%", end: "top top", scrub: true } });
    gsap.from(".reserve__text > *", { autoAlpha: 0, y: 24, duration: 1, stagger: 0.1, ease: "power3.out",
      scrollTrigger: { trigger: reserve, start: "top 40%", once: true } });
  }

  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
