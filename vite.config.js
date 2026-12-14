import { defineConfig } from "vite";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// Include: <!--@header--> / <!--@footer--> werden durch src/partials/*.html ersetzt.
const partials = () => ({
  name: "html-partials",
  transformIndexHtml(html) {
    return html.replace(/<!--@(\w+)-->/g, (_, name) => readFileSync(resolve(__dirname, `src/partials/${name}.html`), "utf8"));
  },
});

export default defineConfig({
  plugins: [partials()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        impressum: resolve(__dirname, "impressum/index.html"),
        datenschutz: resolve(__dirname, "datenschutz/index.html"),
        notfound: resolve(__dirname, "404.html"),
      },
    },
  },
});
