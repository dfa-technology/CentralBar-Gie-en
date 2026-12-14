import "@fontsource/bebas-neue/latin-400.css";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/bodoni-moda/latin-400-italic.css";
import "@fontsource/bodoni-moda/latin-600-italic.css";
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
const MV = "7"; // Medien-Version: neue Videos umgehen alte Browser-Caches
const vids = $$("video[data-v]");
vids.forEach((v) => { v.muted = true; v.poster = `/media/video/${v.dataset.v}-${posterTier}.webp?v=${MV}`; });
function ensureSrc(v) { if (!v.getAttribute("src")) { v.src = `/media/video/${v.dataset.v}-${tier}.mp4?v=${MV}`; v.load(); } }
function tryPlay(v) { if (videosPaused) return; ensureSrc(v); v.play().catch(() => {}); }
// Normale Videos: nur abspielen, wenn sichtbar. Geschichte-Videos steuert die Szene.
const io = new IntersectionObserver((entries) => entries.forEach((en) => {
  en.target._visible = en.isIntersecting;
  en.isIntersecting ? tryPlay(en.target) : en.target.pause();
}), { rootMargin: "600px 0px" }); // früh laden, damit der Film schon läuft, wenn er ins Bild kommt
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
burger?.addEventListener("click", () => { menu.hidden ? openMenu() : closeMenu(); syncBar(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu && !menu.hidden) { closeMenu(); burger.focus(); } });

const mbar = $("[data-mbar]");
const foot = $(".foot");
let footSeen = false;
function syncBar() {
  if (!mbar) return;
  const past = window.scrollY > window.innerHeight * 0.8 || !$(".hero");
  mbar.classList.toggle("is-on", past && !footSeen && (!menu || menu.hidden));
}
if (mbar && foot) new IntersectionObserver(([e]) => { footSeen = e.isIntersecting; syncBar(); }).observe(foot);
window.addEventListener("scroll", syncBar, { passive: true });
syncBar();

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

  /* Geschichte (11eleven): der Film läuft einfach durch, beim Scrollen wechselt nur der Satz */
  const story = $("[data-story]");
  if (story) {
    const lines = $$(".story__line", story);
    const tl = gsap.timeline({ scrollTrigger: { trigger: story, start: "top top", end: "bottom bottom", scrub: small ? 0.4 : 0.8 } });
    lines.forEach((line, i) => {
      // Satz steigt weich auf und blendet ein, steht, steigt weiter und blendet aus – der nächste überlappt leicht
      tl.fromTo(line, { y: i === 0 ? 0 : 46, autoAlpha: i === 0 ? 1 : 0 }, { y: 0, autoAlpha: 1, duration: 0.42, ease: "power2.out" }, i === 0 ? 0 : i - 0.32);
      if (i < lines.length - 1) tl.to(line, { y: -46, autoAlpha: 0, duration: 0.42, ease: "power2.in" }, i + 0.5);
      else tl.to({}, { duration: 0.4 }, i + 0.5); // letzter Satz bleibt kurz stehen
    });
    tl.fromTo(".story__progress span", { scaleY: 0 }, { scaleY: 1, ease: "none", duration: tl.duration() }, 0);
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

  $$("[data-fade]").forEach((el) => {
    gsap.from(el, { autoAlpha: 0, y: 36, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%", once: true } });
  });
  // Große Zeilen gleiten aus einer Maske nach oben (ohne Rucken, nur transform)
  $$("[data-mask]").filter((el) => !el.closest("[data-fact]")).forEach((el) => {
    gsap.fromTo(el.firstElementChild, { yPercent: 110 }, { yPercent: 0, duration: 1.5, ease: "expo.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });

  /* Fakten: kleine Zeile, dann große Zeile */
  $$("[data-fact]").forEach((el) => {
    gsap.timeline({ scrollTrigger: { trigger: el, start: "top 85%", once: true } })
      .from(el.querySelector(".fact__small"), { autoAlpha: 0, y: 24, duration: 1.1, ease: "expo.out" }, 0)
      .fromTo(el.querySelector(".fact__big > span"), { yPercent: 110 }, { yPercent: 0, duration: 1.6, ease: "expo.out" }, 0.08);
  });

  /* Reservierung (11eleven): Fotos fliegen zur Collage zusammen, Collage zoomt bis das Mittelbild füllt */
  const reserve = $("[data-reserve]");
  if (reserve) {
    // Wie 11eleven: die ganze Collage samt Text zoomt gemeinsam, bis das Mittelbild den Schirm füllt
    gsap.timeline({ scrollTrigger: { trigger: reserve, start: "top 85%", end: small ? "top -90%" : "top -130%", scrub: small ? 0.4 : 0.9, invalidateOnRefresh: true } })
      .fromTo("[data-collage]", { scale: 0.4 }, { scale: 1, ease: "power1.inOut", duration: 1 }, 0)
      .fromTo(".reserve__text", { autoAlpha: 0.3 }, { autoAlpha: 1, ease: "none", duration: 0.35 }, 0.55);
    // Danach steht das Bild, und der Lila-Footer schiebt sich darüber (CSS: negativer Abstand)
  }

  /* Footer-Schriftzug kommt von unten */
  const fm = $(".foot__mark");
  if (fm) gsap.from($$("span", fm), { yPercent: 60, autoAlpha: 0, duration: 1.2, stagger: 0.08, ease: "expo.out",
    scrollTrigger: { trigger: fm, start: "top 92%", once: true } });

  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

/* ---------- Reservierungsanfrage ---------- */
const form = $("[data-form]");
if (form) {
  const pad = (n) => String(n).padStart(2, "0");
  const d = new Date();
  const today = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dateEl = $("[data-date]", form);
  dateEl.min = today;
  // Uhrzeiten in den Öffnungszeiten (16:00 bis 0:30, letzte Anfrage eine halbe Stunde vor Schluss)
  const timeEl = $("[data-time]", form);
  for (let m = 16 * 60; m <= 24 * 60 + 30; m += 30) {
    const t = `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
    timeEl.add(new Option(`${t} Uhr`, t));
  }
  const persEl = $("[data-persons]", form);
  for (let p = 1; p <= 12; p++) persEl.add(new Option(p === 1 ? "1 Person" : `${p} Personen`, String(p)));
  persEl.add(new Option("Mehr als 12 Personen", "13+"));
  $("[data-t]", form).value = String(Date.now());
  const status = $("[data-status]", form);
  const btn = $(".form__send", form);
  const say = (msg, ok) => { status.innerHTML = msg; status.className = `form__status ${ok ? "is-ok" : "is-err"}`; };
  form.addEventListener("input", (e) => e.target.removeAttribute("aria-invalid"));
  // Rückkehr nach dem Absenden ohne JavaScript
  const back = new URLSearchParams(location.search).get("anfrage");
  if (back === "ok") say("Danke! Ihre Anfrage ist bei uns angekommen. Wir melden uns so bald wie möglich.", true);
  else if (back === "fehler") say('Das hat leider nicht geklappt. Bitte rufen Sie uns an: <a href="tel:+496419845337">0641 9845337</a>.', false);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const bad = $$("[required]", form).filter((el) => (el.type === "checkbox" ? !el.checked : !el.value.trim()) || (el.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim())));
    $$("[aria-invalid]", form).forEach((el) => el.removeAttribute("aria-invalid"));
    if (bad.length) {
      bad.forEach((el) => el.setAttribute("aria-invalid", "true"));
      bad[0].focus();
      say("Bitte füllen Sie die markierten Felder aus.", false);
      return;
    }
    btn.disabled = true;
    say("Wird gesendet …", true);
    const data = new FormData(form);
    try {
      const res = await fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) throw new Error(out.error || "send");
      form.reset();
      $("[data-t]", form).value = String(Date.now());
      say("Danke! Ihre Anfrage ist bei uns angekommen. Wir melden uns so bald wie möglich.", true);
    } catch (err) {
      // Rückfall: E-Mail-Programm mit allen Angaben öffnen
      const body = ["name", "email", "telefon", "datum", "uhrzeit", "personen", "nachricht"].map((k) => `${k}: ${data.get(k) || ""}`).join("\n");
      const href = `mailto:info@centralbargiessen.de?subject=${encodeURIComponent("Reservierungsanfrage")}&body=${encodeURIComponent(body)}`;
      say(`Das hat leider nicht geklappt. <a href="${href}">Anfrage per E-Mail senden</a> oder anrufen: <a href="tel:+496419845337">0641 9845337</a>.`, false);
    } finally {
      btn.disabled = false;
    }
  });
}
