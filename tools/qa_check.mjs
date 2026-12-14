#!/usr/bin/env node
// DFA Website-QA (aus Skill dfa-website-launch): node tools/qa_check.mjs <url> [--out qa-screens]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith("--"));
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const outDir = opt("--out", "qa-screens");
fs.mkdirSync(outDir, { recursive: true });
const results = []; const add = (level, msg) => results.push({ level, msg });
const browser = await chromium.launch();
try {
  for (const vp of [{ name: "desktop", width: 1440, height: 900 }, { name: "mobil", width: 390, height: 844, isMobile: true }]) {
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: !!vp.isMobile, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errs = []; const external = new Set();
    page.on("console", (m) => m.type() === "error" && errs.push(m.text()));
    page.on("pageerror", (e) => errs.push(String(e)));
    page.on("request", (r) => { if (/fonts\.(googleapis|gstatic)\.com/.test(r.url())) external.add(r.url()); });
    const resp = await page.goto(url, { waitUntil: "networkidle", timeout: 60000 });
    if (!resp || resp.status() >= 400) add("FEHLER", `[${vp.name}] Status ${resp?.status()}`);
    await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); });
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(outDir, `${vp.name}-oben.png`) });
    await page.screenshot({ path: path.join(outDir, `${vp.name}-ganz.png`), fullPage: true });
    errs.length ? add("FEHLER", `[${vp.name}] ${errs.length} Konsolenfehler: ${errs.slice(0, 3).join(" | ")}`) : add("OK", `[${vp.name}] keine Konsolenfehler`);
    if (external.size) add("FEHLER", `[${vp.name}] Google Fonts extern geladen`);
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) add("FEHLER", `[${vp.name}] horizontaler Überlauf`);
    if (vp.name === "desktop") {
      const info = await page.evaluate(() => {
        const q = (s) => document.querySelector(s); const imgs = [...document.images];
        const a = q('.dfa-signatur a[href*="dfa-technology.de"]');
        return { lang: document.documentElement.lang, title: document.title, desc: q('meta[name="description"]')?.content || "",
          h1: document.querySelectorAll("h1").length, noAlt: imgs.filter((i) => !i.hasAttribute("alt")).length,
          noSize: imgs.filter((i) => !i.getAttribute("width") || !i.getAttribute("height")).length,
          jsonld: document.querySelectorAll('script[type="application/ld+json"]').length,
          sig: !!a && document.body.innerText.includes("Erstellt von:") && !!a.querySelector("img[alt]") && (a.rel || "").includes("noopener"),
          placeholders: (document.body.innerText.match(/\[FEHLT|Lorem ipsum|TODO/gi) || []).length,
          links: [...document.querySelectorAll("a[href]")].map((x) => x.href).filter((h) => h.startsWith(location.origin)) };
      });
      info.lang === "de" ? add("OK", 'lang="de"') : add("FEHLER", "lang fehlt");
      info.title.length > 60 ? add("WARNUNG", `Title ${info.title.length} Zeichen`) : add("OK", `Title: ${info.title}`);
      info.desc.length < 110 || info.desc.length > 165 ? add("WARNUNG", `Description ${info.desc.length} Zeichen`) : add("OK", "Description ok");
      info.h1 === 1 ? add("OK", "genau eine H1") : add("FEHLER", `${info.h1} H1`);
      if (info.noAlt) add("FEHLER", `${info.noAlt} Bilder ohne alt`);
      if (info.noSize) add("WARNUNG", `${info.noSize} Bilder ohne Maße`);
      info.jsonld ? add("OK", "JSON-LD vorhanden") : add("WARNUNG", "kein JSON-LD");
      info.sig ? add("OK", "DFA-Footer-Signatur ok") : add("FEHLER", "DFA-Footer-Signatur unvollständig");
      if (info.placeholders) add("WARNUNG", `${info.placeholders} [FEHLT]-Platzhalter (vom Kunden zu liefern)`);
      const broken = [];
      for (const l of [...new Set(info.links.map((l) => l.split("#")[0]))]) { const r = await ctx.request.get(l); if (r.status() >= 400) broken.push(`${r.status()} ${l}`); }
      broken.length ? add("FEHLER", `kaputte Links: ${broken.join(", ")}`) : add("OK", "interne Links ok");
      const rm = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
      const p2 = await rm.newPage(); await p2.goto(url, { waitUntil: "networkidle" });
      const hidden = await p2.evaluate(() => [...document.querySelectorAll("h1,h2,h3,p,img")].filter((e) => { const cs = getComputedStyle(e); return e.offsetParent !== null && (cs.opacity === "0" || cs.visibility === "hidden"); }).length);
      hidden ? add("FEHLER", `Reduced Motion: ${hidden} unsichtbar`) : add("OK", "Reduced Motion: alles sichtbar");
      await rm.close();
    }
    await ctx.close();
  }
} finally { await browser.close(); }
const order = { FEHLER: 0, WARNUNG: 1, OK: 2 };
results.sort((a, b) => order[a.level] - order[b.level]);
for (const r of results) console.log(`${r.level === "OK" ? "OK " : r.level === "WARNUNG" ? "WARN" : "ERR "} ${r.msg}`);
process.exit(results.some((r) => r.level === "FEHLER") ? 1 : 0);
