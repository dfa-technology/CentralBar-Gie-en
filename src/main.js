import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/bodoni-moda/latin-400-italic.css";
import "./styles/main.css";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { hours, fmt } from "./content.js";

gsap.registerPlugin(ScrollTrigger);
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = window.matchMedia("(max-width: 760px)").matches;
const touch = window.matchMedia("(pointer: coarse)").matches;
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

/* ---------- Schriftzug exakt auf volle Breite ---------- */
function fitWords() {
  $$("[data-fit]").forEach((el) => {
    el.style.fontSize = "100px";
    const w = el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft || 0) - parseFloat(getComputedStyle(el.parentElement).paddingRight || 0);
    // Breite des Inhalts bei 100px messen (Lücke skaliert mit em)
    const spans = $$("span", el);
    const natural = spans.reduce((s, sp) => s + sp.getBoundingClientRect().width, 0) + 0.18 * 100 * (spans.length - 1);
    el.style.fontSize = `${Math.floor((100 * w) / natural * 0.995)}px`;
  });
}
fitWords();
document.fonts.load('100px "Bebas Neue"').then(fitWords).catch(() => {});
document.fonts.ready.then(fitWords);
let rz;
window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { fitWords(); ScrollTrigger.refresh(); }, 150); });

/* ---------- Videos: passende Stufe wählen (Handy hochkant, HD 60 fps, 4K) ---------- */
const conn = navigator.connection || {};
const tier = small ? "m"
  : (Math.max(screen.width, screen.height) * (window.devicePixelRatio || 1) >= 2560 && !conn.saveData && !/(^|-)2g$/.test(conn.effectiveType || "")) ? "4k"
  : "hd";
const posterTier = small ? "m" : "hd";
let videosPaused = reduce || sessionStorage.getItem("cb-videos") === "off";
const vids = $$("video[data-v]");
vids.forEach((v) => { v.muted = true; v.poster = `/media/video/${v.dataset.v}-${posterTier}.webp`; });
function ensureSrc(v) { if (!v.getAttribute("src")) { v.src = `/media/video/${v.dataset.v}-${tier}.mp4`; v.load(); } }
function tryPlay(v) { if (videosPaused) return; ensureSrc(v); v.play().catch(() => {}); }
// Normale Videos: nur abspielen, wenn sichtbar. Geschichte-Videos steuert die Szene.
const io = new IntersectionObserver((entries) => entries.forEach((en) => {
  en.target._visible = en.isIntersecting;
  en.isIntersecting ? tryPlay(en.target) : en.target.pause();
}), { rootMargin: "120px" });
vids.filter((v) => !v.hasAttribute("data-story-video")).forEach((v) => io.observe(v));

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
  vids.forEach((v) => {
    if (videosPaused) v.pause();
    else if (v._visible || v._active) tryPlay(v);
  });
});
if (!vids.length && toggle) toggle.hidden = true;

/* ---------- Scrollen ---------- */
// Lenis nur fürs Mausrad; auf Touch bleibt das native Scrollen (flüssiger, kein Ruckeln)
let lenis = null;
if (!reduce && !touch) {
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true, syncTouch: false });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const scrollToEl = (t) => {
  if (lenis) lenis.scrollTo(t, { duration: 1.3 });
  else t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
};
$$('a[href^="#"], a[href^="/#"]').forEach((a) => a.addEventListener("click", (e) => {
  const id = a.getAttribute("href").replace(/^\//, "");
  const t = id.length > 1 && $(id);
  if (!t) return;
  e.preventDefault();
  closeMenu();
  scrollToEl(t);
  history.replaceState(null, "", id);
}));

/* ---------- Header + Menü ---------- */
const hdr = $("[data-hdr]");
const burger = $("[data-burger]");
const menu = $("[data-menu]");
function openMenu() {
  menu.hidden = false; burger.setAttribute("aria-expanded", "true"); burger.setAttribute("aria-label", "Menü schließen");
  hdr.classList.add("menu-open"); document.body.style.overflow = "hidden"; lenis?.stop();
  menu.querySelector("a")?.focus({ preventScroll: true });
}
function closeMenu() {
  if (!menu || menu.hidden) return;
  menu.hidden = true; burger.setAttribute("aria-expanded", "false"); burger.setAttribute("aria-label", "Menü öffnen");
  hdr.classList.remove("menu-open"); document.body.style.overflow = ""; lenis?.start();
}
burger?.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu && !menu.hidden) { closeMenu(); burger.focus(); } });

// Header: nach dem Hero dunkel hinterlegt, beim Runterscrollen weg, beim Hochscrollen zurück
if (hdr) {
  let last = 0;
  const onScroll = () => {
    const y = window.scrollY;
    hdr.classList.toggle("is-solid", y > window.innerHeight * 0.6);
    if (!reduce && y > last + 4 && y > window.innerHeight) hdr.classList.add("is-hidden");
    else if (y < last - 4 || y < window.innerHeight) hdr.classList.remove("is-hidden");
    toggle?.classList.toggle("is-hidden", small && hdr.classList.contains("is-hidden"));
    last = y;
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

/* ---------- Bewegung (nur transform / opacity) ---------- */
if (!reduce) {
  const hero = $(".hero");
  if (hero) {
    // Einstieg beim Laden
    gsap.timeline({ defaults: { ease: "expo.out" } })
      .from(".hero__bg", { autoAlpha: 0, duration: 1.6 })
      .from(".hero .wordmark span", { yPercent: 105, autoAlpha: 0, duration: 1.3, stagger: 0.08 }, 0.1)
      .from(".strip__center img", { autoAlpha: 0, scale: 0.85, duration: 1.2 }, 0.3)
      .from(".strip__side--l img", { autoAlpha: 0, x: 40, duration: 1.1, stagger: { each: 0.06, from: "end" } }, 0.35)
      .from(".strip__side--r img", { autoAlpha: 0, x: -40, duration: 1.1, stagger: 0.06 }, 0.35)
      .from("[data-hero-fade]", { autoAlpha: 0, y: 16, duration: 1, stagger: 0.12 }, 0.7);
    // Beim Rausscrollen: Streifen öffnet sich nach außen (11eleven), Schriftzug zieht nach oben
    gsap.timeline({ scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } })
      .to(".strip__side--l", { xPercent: -30, autoAlpha: 0, ease: "none" }, 0)
      .to(".strip__side--r", { xPercent: 30, autoAlpha: 0, ease: "none" }, 0)
      .to(".strip__center", { scale: 0.7, autoAlpha: 0, ease: "none" }, 0)
      .to(".hero__top", { yPercent: -40, ease: "none" }, 0);
  }

  /* Geschichte: feste Bühne, Szenen blenden beim Scrollen ineinander */
  const story = $("[data-story]");
  if (story) {
    const scenes = $$(".story__scene", story);
    const sv = scenes.map((s) => s.querySelector("video"));
    let active = -1;
    const setActive = (i) => {
      if (i === active) return;
      active = i;
      sv.forEach((v, k) => {
        v._active = k === i;
        if (k === i) tryPlay(v);
        else if (k === i + 1) ensureSrc(v); // nächste Szene vorladen
        else v.pause();
      });
    };
    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: story, start: "top top", end: "bottom bottom", scrub: small ? true : 0.5,
        onUpdate: (st) => setActive(Math.min(scenes.length - 1, Math.round(st.progress * (scenes.length - 1)))),
        onToggle: (st) => { if (!st.isActive) sv.forEach((v) => v.pause()); else if (sv[active]) tryPlay(sv[active]); },
      },
    });
    scenes.forEach((s, i) => {
      const line = s.querySelector(".story__line");
      if (i > 0) tl.fromTo(s, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: "none" }, i - 0.5);
      tl.fromTo(line, { y: 30, autoAlpha: i === 0 ? 1 : 0 }, { y: -30, autoAlpha: 1, duration: 1, ease: "none" }, i - 0.5);
      if (i < scenes.length - 1) tl.to(line, { autoAlpha: 0, duration: 0.25, ease: "none" }, i + 0.25);
      // Leichter Zoom nur am Desktop – auf dem Handy kostet das Skalieren von Video zu viel
      if (!small) tl.fromTo(s.querySelector("video"), { scale: 1.06 }, { scale: 1, duration: 1.5, ease: "none" }, i - 0.5);
    });
    tl.fromTo(".story__progress span", { scaleX: 0 }, { scaleX: 1, ease: "none", duration: tl.duration() }, 0);
    setActive(0);
  }

  /* Wort-Stapel: Wörter ziehen unterschiedlich schnell seitwärts (Hookah Place) */
  $$(".w[data-speed]").forEach((el) => {
    const s = parseFloat(el.dataset.speed) * (small ? 0.5 : 1);
    gsap.fromTo(el, { xPercent: s * -100 }, { xPercent: s * 100, ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
  });
  // Kringel um die Überschrift wird gezeichnet
  const doodle = $(".doodle path");
  if (doodle) {
    const len = doodle.getTotalLength();
    gsap.fromTo(doodle, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, duration: 1.6, ease: "power2.inOut",
      scrollTrigger: { trigger: ".doodle", start: "top 80%", once: true } });
  }

  /* Karte: schwebende Fotos mit unterschiedlicher Geschwindigkeit (nur Desktop) */
  if (!small) $$(".fl").forEach((el) => {
    gsap.fromTo(el, { yPercent: 0 }, { yPercent: -parseFloat(el.dataset.speed) * 260, ease: "none",
      scrollTrigger: { trigger: ".menu-sec", start: "top bottom", end: "bottom top", scrub: true } });
  });
  $$("[data-fade]").forEach((el) => {
    gsap.from(el, { autoAlpha: 0, y: 40, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });

  /* Fakten: kleine Zeile, dann große Zeile; Foto driftet */
  $$("[data-fact]").forEach((el) => {
    gsap.from([el.querySelector(".fact__small"), el.querySelector(".fact__big")], { autoAlpha: 0, y: 50, duration: 1.1, stagger: 0.12, ease: "expo.out",
      scrollTrigger: { trigger: el, start: "top 82%", once: true } });
    gsap.fromTo(el.querySelector(".fact__img"), { yPercent: 30 }, { yPercent: -50, ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
  });

  /* Reservierung (11eleven): Fotos fliegen zur Collage zusammen, Collage zoomt bis das Mittelbild füllt */
  const reserve = $("[data-reserve]");
  if (reserve) {
    const pieces = $$(".cp", reserve);
    // Jedes Foto kommt von weiter außen (weg vom Mittelpunkt) und blendet auf
    const out = (el) => {
      const W = reserve.clientWidth, H = window.innerHeight;
      const cx = el.offsetLeft + el.offsetWidth / 2 - W / 2, cy = el.offsetTop + el.offsetHeight / 2 - H / 2;
      return { x: cx * 0.45, y: cy * 0.45 };
    };
    gsap.timeline({ scrollTrigger: { trigger: reserve, start: "top 70%", end: small ? "top -95%" : "top -135%", scrub: small ? true : 0.6, invalidateOnRefresh: true } })
      .fromTo(pieces, { x: (i, el) => out(el).x, y: (i, el) => out(el).y, autoAlpha: 0 },
        { x: 0, y: 0, autoAlpha: 1, ease: "power2.out", duration: 0.9, stagger: 0.06 }, 0)
      .fromTo(".reserve__text", { autoAlpha: 0, y: 40 }, { autoAlpha: 0, y: 40, duration: 0.01 }, 0)
      .fromTo("[data-collage]", { scale: 0.4 }, { scale: 1, ease: "power2.inOut", duration: 2 }, 1)
      .to(".reserve__text", { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" }, 2.7);
    // Danach steht das Bild, und der Lila-Footer schiebt sich darüber (CSS: negativer Abstand)
  }

  /* Footer-Schriftzug kommt von unten */
  const fm = $(".foot__mark");
  if (fm) gsap.from($$("span", fm), { yPercent: 60, autoAlpha: 0, duration: 1.2, stagger: 0.08, ease: "expo.out",
    scrollTrigger: { trigger: fm, start: "top 92%", once: true } });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
}
