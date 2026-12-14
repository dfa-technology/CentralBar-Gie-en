# Central Bar Gießen – Website

Neue Premium-Website für die Central Bar, Löbers Hof 10, 35390 Gießen (seit 1991).
Erstellt von DFA Technology.

## Aufbau (Onepager nach Referenz 11eleven)

1. **Intro** – Video im Hintergrund, Bilderstreifen mit dem Logo in der Mitte, „Tisch anfragen“
2. **Geschichte** (`#geschichte`) – feste Bühne, sechs Vollbild-Szenen blenden beim Scrollen ineinander, je eine Textzeile; „Geschichte überspringen“
3. **Karte** (`#karte`) – zentrierte Liste mit schwebenden Fotos (Parallax), Logo als Wasserzeichen
4. **Reservierung** (`#reservieren`) – gerahmtes Video öffnet sich beim Scrollen auf volle Breite
5. **Kontakt** (`#kontakt`) – einfarbig in Blush, Telefon, Adresse, Live-Öffnungsstatus, DFA-Signatur

Immer sichtbar: das Logo oben in der Mitte (wandert aus dem Intro nach oben) und unten links der Schalter zum Pausieren der Videos.
Impressum und Datenschutz sind eigene Seiten. Die alten URLs `/philosophie/`, `/karte/`, `/kontakt/` leitet `public/.htaccess` per 301 auf die Abschnitte um.

## Technik

- Vite, GSAP + ScrollTrigger, Lenis
- Schriften lokal: Belleza (Optima-Charakter wie die Referenz), Bodoni Moda Italic für Zutaten
- Videos: aus den Fotos gerenderte Kamerafahrten (`tools/make_media.py`), Kacheln für den Streifen (`tools/make_tiles.py`); Videos laden erst bei Bedarf, bei „Bewegung reduzieren“ nur Standbilder
- Keine Tracking-Cookies, keine eingebetteten Karten (Maps nur als Link)

## Befehle

```bash
npm install
npm run dev
npm run build
npm run media                       # Videos und Bilder neu erzeugen
python3 tools/make_tiles.py         # Kacheln neu erzeugen
node tools/qa_check.mjs http://localhost:4173/
```

## Offen (vom Kunden zu liefern, auf der Seite als [FEHLT: …] markiert)

- Preise, Hauscocktails, Happy-Hour-Zeiten
- Impressum: Firma/Rechtsform, Inhaber, E-Mail, ggf. USt-IdNr.
- Datenschutz: Hoster
- Story-Texte sind ein DFA-Entwurf – mit den Betreibern abstimmen
