import "@fontsource/bodoni-moda/400.css";
import "@fontsource/bodoni-moda/400-italic.css";
import "@fontsource/bodoni-moda/500.css";
import "@fontsource-variable/jost";
import "./styles/motion-base.css";
import "./styles/main.css";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { hours, fmt } from "./content.js";

gsap.registerPlugin(ScrollTrigger, SplitText);
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = window.matchMedia("(pointer: fine)").matches;
const html = document.documentElement;

/* ---------- Öffnungsstatus live (Zeitzone Berlin) ---------- */
function berlinNow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  return { wd, h: parseInt(get("hour"), 10) + parseInt(get("minute"), 10) / 60 };
}
function openState() {
  const { wd, h } = berlinNow();
  const y = hours[(wd + 6) % 7]; // Vortag: läuft der noch über Mitternacht?
  if (h < y.close - 24) return { open: true, text: `Geöffnet bis ${fmt(y.close)} Uhr`, today: (wd + 6) % 7 };
  const t = hours[wd];
  if (h >= t.open) return { open: true, text: `Heute geöffnet bis ${fmt(t.close)} Uhr`, today: wd };
  return { open: false, text: `Heute ab ${fmt(t.open)} Uhr geöffnet`, today: wd };
}
const state = openState();
document.querySelectorAll("[data-open-status]").forEach((el) => {
  el.textContent = state.text;
  el.classList.toggle("is-open", state.open);
});
document.querySelectorAll("[data-hours]").forEach((tbl) => {
  const order = [1, 2, 3, 4, 5, 6, 0];
  tbl.innerHTML = order.map((i) => {
    const d = hours[i];
    const cur = i === state.today ? ' class="is-today" aria-current="date"' : "";
    return `<tr${cur}><th scope="row">${d.day}</th><td>${fmt(d.open)} – ${fmt(d.close)} Uhr</td></tr>`;
  }).join("");
});
document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));

/* ---------- Mobiles Menü ---------- */
const toggle = document.querySelector(".nav__toggle");
const menu = document.getElementById("menu");
if (toggle && menu) {
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    toggle.setAttribute("aria-label", open ? "Menü öffnen" : "Menü schließen");
    html.classList.toggle("menu-open", !open);
    if (open) { setTimeout(() => (menu.hidden = true), 500); } else { menu.hidden = false; }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && html.classList.contains("menu-open")) toggle.click(); });
}

/* ---------- Videos: Mobil/Desktop-Quelle, nur abspielen, wenn sichtbar ---------- */
const small = window.matchMedia("(max-width: 760px)").matches;
document.querySelectorAll("video[data-src]").forEach((v) => {
  const src = small && v.dataset.srcMobile ? v.dataset.srcMobile : v.dataset.src;
  if (small && v.dataset.posterMobile) v.poster = v.dataset.posterMobile;
  v.muted = true;
  if (reduce) return; // nur Poster bei reduzierter Bewegung
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        if (!v.src) { v.src = src; v.load(); }
        v.play().catch(() => {});
      } else if (v.src) v.pause();
    });
  }, { rootMargin: "200px" });
  io.observe(v);
});

/* ---------- Cookie-Hinweis + Karte erst nach Zustimmung ---------- */
const cookie = document.querySelector("[data-cookie]");
const consent = localStorage.getItem("cb-consent");
function loadMaps() {
  document.querySelectorAll("[data-map]").forEach((m) => {
    if (m.querySelector("iframe")) return;
    m.innerHTML = `<iframe title="Karte: Central Bar, Löbers Hof 10, Gießen" loading="lazy" referrerpolicy="no-referrer-when-downgrade"
      src="https://www.google.com/maps?q=Central+Bar,+L%C3%B6bers+Hof+10,+35390+Gie%C3%9Fen&output=embed"></iframe>`;
  });
}
if (cookie) {
  // Kein automatisches Banner: es werden keine einwilligungspflichtigen Cookies gesetzt.
  // Externe Karten fragen direkt an Ort und Stelle; Einstellungen über den Footer.
  cookie.querySelectorAll("[data-cookie-choice]").forEach((b) => b.addEventListener("click", () => {
    localStorage.setItem("cb-consent", b.dataset.cookieChoice);
    cookie.hidden = true;
    if (b.dataset.cookieChoice === "all") loadMaps();
  }));
}
document.querySelectorAll("[data-cookie-open]").forEach((b) => b.addEventListener("click", () => (cookie.hidden = false)));
if (consent === "all") loadMaps();
document.querySelectorAll("[data-map-load]").forEach((b) => b.addEventListener("click", () => {
  localStorage.setItem("cb-consent", "all"); if (cookie) cookie.hidden = true; loadMaps();
}));

/* ---------- Motion ---------- */
if (!reduce) {
  html.classList.add("motion-ok");

  const lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.__lenis = lenis;

  // Navigation: beim Runterscrollen verstecken, beim Hochscrollen zeigen
  const nav = document.querySelector("[data-nav-root]");
  let last = 0;
  lenis.on("scroll", ({ scroll }) => {
    nav.classList.toggle("is-scrolled", scroll > 40);
    nav.classList.toggle("is-hidden", scroll > last && scroll > 400 && !html.classList.contains("menu-open"));
    last = scroll;
  });

  // Loader nur beim ersten Besuch der Sitzung (max. ~1,5 s)
  const loader = document.querySelector(".loader");
  const first = !sessionStorage.getItem("cb-seen");
  sessionStorage.setItem("cb-seen", "1");
  const intro = gsap.timeline({ defaults: { ease: "expo.out" } });
  if (loader && first) {
    intro.set(loader, { autoAlpha: 1 })
      .fromTo(".loader__logo", { scale: 0.86, autoAlpha: 0, rotate: -8 }, { scale: 1, autoAlpha: 1, rotate: 0, duration: 0.9 })
      .fromTo(".loader__line", { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: "power2.inOut" }, 0.2)
      .to(loader, { clipPath: "inset(0 0 100% 0)", duration: 0.8, ease: "power3.inOut" }, 0.95);
  } else if (loader) {
    loader.remove();
  }

  // Hero-Einstieg
  const heroTitle = document.querySelector("[data-hero-title]");
  if (heroTitle) {
    document.fonts.ready.then(() => {
      const split = SplitText.create(heroTitle, { type: "chars", mask: "chars" });
      heroTitle.style.visibility = "visible";
      intro.from(split.chars, { yPercent: 115, duration: 1.1, stagger: 0.04, ease: "expo.out" }, first ? 1.1 : 0.1)
        .from(document.querySelectorAll("[data-hero-fade]"), { y: 24, autoAlpha: 0, duration: 0.9, stagger: 0.1, ease: "power3.out" }, "-=0.8")
        .from(document.querySelectorAll(".hero__media"), { scale: 1.12, duration: 2.2, ease: "power3.out" }, first ? 0.9 : 0);
    });
    if (document.querySelector(".hero")) gsap.to(".hero__media", { yPercent: 18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    if (document.querySelector(".hero")) gsap.to(".hero__content", { yPercent: -25, autoAlpha: 0.2, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  }

  // Reveals
  gsap.utils.toArray("[data-reveal]").forEach((el) => {
    gsap.fromTo(el, { y: 50, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 85%", once: true } });
  });
  document.fonts.ready.then(() => {
    gsap.utils.toArray("[data-split]").forEach((el) => {
      SplitText.create(el, { type: "lines", mask: "lines", autoSplit: true,
        onSplit: (self) => gsap.from(self.lines, { yPercent: 110, duration: 0.95, ease: "expo.out", stagger: 0.08,
          scrollTrigger: { trigger: el, start: "top 82%", once: true } }) });
      el.style.visibility = "visible";
    });
    // Signatur: Statement-Text färbt sich beim Scrollen Wort für Wort ein
    gsap.utils.toArray("[data-scrub-words]").forEach((el) => {
      const s = SplitText.create(el, { type: "words" });
      el.style.visibility = "visible";
      gsap.fromTo(s.words, { opacity: 0.16 }, { opacity: 1, stagger: 0.05, ease: "none",
        scrollTrigger: { trigger: el, start: "top 78%", end: "bottom 45%", scrub: true } });
    });
    ScrollTrigger.refresh();
  });
  gsap.utils.toArray("[data-img-reveal]").forEach((el) => {
    const media = el.querySelector("img, video");
    const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 82%", once: true } });
    tl.fromTo(el, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "expo.out" });
    if (media) tl.fromTo(media, { scale: 1.25 }, { scale: 1, duration: 1.4, ease: "expo.out" }, 0);
  });
  gsap.utils.toArray("[data-parallax]").forEach((el) => {
    const speed = parseFloat(el.dataset.parallax || "0.15");
    gsap.to(el, { yPercent: -speed * 100, ease: "none",
      scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
  });

  // Zahlen hochzählen
  gsap.utils.toArray("[data-count]").forEach((el) => {
    const end = parseFloat(el.dataset.count.replace(",", "."));
    const dec = el.dataset.count.includes(",") ? 1 : 0;
    const o = { v: dec ? 0 : Math.max(0, end - (end > 1000 ? 60 : end)) };
    gsap.to(o, { v: end, duration: 1.8, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%", once: true },
      onUpdate: () => (el.textContent = o.v.toFixed(dec).replace(".", ",")) });
  });

  // Horizontale Sektion (Karte) – nur Desktop
  const mm = gsap.matchMedia();
  mm.add("(min-width: 900px)", () => {
    const track = document.querySelector("[data-hscroll-track]");
    if (!track) return;
    const dist = () => track.scrollWidth - window.innerWidth;
    gsap.to(track, { x: () => -dist(), ease: "none",
      scrollTrigger: { trigger: "[data-hscroll]", start: "top top", end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true } });
  });

  // Marquee
  gsap.utils.toArray("[data-marquee]").forEach((m) => {
    const inner = m.querySelector(".marquee__inner");
    inner.innerHTML += inner.innerHTML;
    const tw = gsap.to(inner, { xPercent: -50, duration: 38, ease: "none", repeat: -1 });
    ScrollTrigger.create({ trigger: m, onUpdate: (s) => gsap.to(tw, { timeScale: s.direction === 1 ? 1 : -1, duration: 0.4, overwrite: true }) });
  });

  // Magnet-Buttons + Cursor (nur Maus)
  if (fine) {
    document.querySelectorAll("[data-magnetic]").forEach((b) => {
      const xTo = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" });
      const yTo = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.3); yTo((e.clientY - r.top - r.height / 2) * 0.4);
      });
      b.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
    const cur = document.querySelector(".cursor");
    if (cur) {
      html.classList.add("has-cursor");
      const cx = gsap.quickTo(cur, "x", { duration: 0.35, ease: "power3.out" });
      const cy = gsap.quickTo(cur, "y", { duration: 0.35, ease: "power3.out" });
      window.addEventListener("pointermove", (e) => { cx(e.clientX); cy(e.clientY); });
      document.querySelectorAll("[data-cursor]").forEach((el) => {
        el.addEventListener("pointerenter", () => { cur.classList.add("is-label"); cur.querySelector("span").textContent = el.dataset.cursor; });
        el.addEventListener("pointerleave", () => cur.classList.remove("is-label"));
      });
      document.querySelectorAll("a, button").forEach((el) => {
        el.addEventListener("pointerenter", () => cur.classList.add("is-link"));
        el.addEventListener("pointerleave", () => cur.classList.remove("is-link"));
      });
    }
  }

  // Raum-Karten: Video läuft bei Hover schneller ins Bild (Desktop)
  document.querySelectorAll(".room").forEach((r) => {
    const v = r.querySelector("video");
    r.addEventListener("pointerenter", () => v && (v.playbackRate = 1.6));
    r.addEventListener("pointerleave", () => v && (v.playbackRate = 1));
  });
} else {
  document.querySelector(".loader")?.remove();
}
