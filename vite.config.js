import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Kleine Include-Funktion: <!--@header active="karte"--> / <!--@footer--> werden durch Partials ersetzt.
const partials = () => ({
  name: "html-partials",
  transformIndexHtml(html) {
    return html.replace(/<!--@(\w+)(?:\s+active="(\w+)")?-->/g, (_, name, active) => {
      let p = readFileSync(resolve(__dirname, `src/partials/${name}.html`), "utf8");
      if (active) p = p.replace(`data-nav="${active}"`, `data-nav="${active}" aria-current="page"`);
      return p;
    });
  },
});

export default defineConfig({
  plugins: [partials()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        philosophie: resolve(__dirname, "philosophie/index.html"),
        karte: resolve(__dirname, "karte/index.html"),
        kontakt: resolve(__dirname, "kontakt/index.html"),
        impressum: resolve(__dirname, "impressum/index.html"),
        datenschutz: resolve(__dirname, "datenschutz/index.html"),
        notfound: resolve(__dirname, "404.html"),
      },
    },
  },
});
