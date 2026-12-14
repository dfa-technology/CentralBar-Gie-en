# Central Bar Gießen – Website

Neue Premium-Website für die Central Bar, Löbers Hof 10, 35390 Gießen (seit 1991).
Erstellt von DFA Technology.

## Technik

- Stufe 2 (individuell): Vite (Mehrseiter, keine Onepage), GSAP + ScrollTrigger + SplitText, Lenis
- Schriften lokal über Fontsource (Bodoni Moda, Jost) – keine Verbindung zu Google Fonts
- Google Maps erst nach Klick bzw. Einwilligung
- Seitenübergänge über die View Transitions API
- Videos: aus den Fotos gerenderte Kamerafahrten (`tools/make_media.py`), H.264, `preload="none"`, starten erst im Sichtbereich; bei „Bewegung reduzieren“ nur Standbild

## Seiten

| URL | Datei |
| --- | --- |
| `/` | `index.html` |
| `/philosophie/` | `philosophie/index.html` |
| `/karte/` | `karte/index.html` |
| `/kontakt/` | `kontakt/index.html` |
| `/impressum/` | `impressum/index.html` |
| `/datenschutz/` | `datenschutz/index.html` |
| 404 | `404.html` |

Die URLs entsprechen der alten Seite (`/philosophie/`, `/kontakt/`, `/impressum/`), damit Google-Rankings erhalten bleiben.
Header und Footer liegen in `src/partials/` und werden beim Build eingesetzt. Öffnungszeiten und Kontaktdaten: `src/content.js`.

## Befehle

```bash
npm install
npm run dev        # lokale Vorschau
npm run build      # fertige Seite in dist/
npm run media      # Videos und Bilder aus source-media/ neu erzeugen (Python, Pillow, numpy, ffmpeg)
node tools/qa_check.mjs http://localhost:4173/   # DFA-QA nach `npm run preview`
```

## Offen (vom Kunden zu liefern)

Alle Stellen sind auf der Seite mit `[FEHLT: …]` markiert:

- Impressum: Firmenname/Rechtsform, Inhaber, E-Mail, ggf. USt-IdNr. und Registereintrag
- Datenschutz: Hoster, Speicherdauer der Logfiles
- Karte: Preise, Namen der Hauscocktails, Happy-Hour-Zeiten
- Instagram-Profil, E-Mail-Adresse
- Philosophie-Text: Entwurf von DFA – mit dem Original-Text der alten Seite abgleichen
