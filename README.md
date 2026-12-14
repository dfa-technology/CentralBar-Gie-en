# Central Bar Gießen – Website

Neue Premium-Website für die Central Bar, Löbers Hof 10, 35390 Gießen (seit 1991).
Erstellt von DFA Technology.

## Aufbau (Mischung aus 11eleven und Hookah Place, Akzent Lila)

1. **Header**: Logo links, Burger in der Mitte (öffnet ein Vollbild-Menü mit großem unscharfem „MENÜ“ und einer Karte), Links rechts.
2. **Hero**:
   - „CENTRAL BAR“ über die volle Breite, vom JS eingepasst
   - eine verteilte Wortzeile darunter
   - der Bilderstreifen mit Logo
   - eine Zwei-Zellen-Leiste „Die Karte | Tisch anfragen“
3. **Geschichte** (`#geschichte`): sechs Vollbild-Szenen, die beim Scrollen ineinander blenden.
4. **Angebot** (`#angebot`): riesige gestapelte Wörter mit Parallax, eine Lila-Karte „Die Karte“, die mitwandert, und ein gezeichneter Kringel.
5. **Karte** (`#karte`): Liste mit schwebenden Fotos.
6. **Fakten**: eine kleine und eine riesige Zeile, nur mit echten Daten.
7. **Reservierung** (`#reservieren`): ein gerahmtes Video öffnet sich.
8. **Footer** (`#kontakt`), in Lila:
   - Bildstreifen und dicke Linie
   - Schriftzug
   - Zeilen nach dem Muster Label – Linie – Wert
   - DFA-Signatur

Farben: Lila `#5B2350`, Hover `#7D3270`, Footer bis `#3A1534`, Schrift Blush `#F2CECE`.

## Technik

- Vite, GSAP + ScrollTrigger, Lenis. Lenis läuft nur mit dem Mausrad; auf Touch bleibt das native Scrollen.
- Schriften lokal: Bebas Neue, Inter, Bodoni Moda kursiv.
- Animiert werden nur transform und opacity (dazu clip-path beim Reservieren-Rahmen). Kein mix-blend-mode.
- 4K-Pipeline:
  1. `tools/upscale.py` skaliert die Fotos per KI hoch (OpenCV EDSR x4) nach `source-media/upscaled/`.
  2. `tools/make_media.py` rendert daraus Videos in drei Stufen:

     | Stufe | Auflösung | Bildrate | Wann |
     |---|---|---|---|
     | `4k` | 3840×2160 | 30 fps | Bildschirme ab 2560 physischen Pixeln, ohne Datensparmodus |
     | `hd` | 1920×1080 | 60 fps | Desktop |
     | `m` | 720×1280 | 60 fps | Handy, hochkant |

     Dazu kommen Bilder in 1200 und 2400 px, Kacheln, Logo und das OG-Bild.
  3. Das JS wählt die Stufe pro Gerät. Videos laden erst, wenn sie sichtbar werden.
- Keine Tracking-Cookies, keine eingebetteten Karten (Maps nur als Link).

## Befehle

```bash
npm install
npm run dev
npm run build
pip install "opencv-contrib-python-headless<5"
python3 tools/upscale.py EDSR_x4.pb      # Modell: github.com/Saafke/EDSR_Tensorflow
python3 tools/make_media.py img m hd 4k
node tools/qa_check.mjs http://localhost:4173/
```

## Offen (vom Kunden zu liefern, auf der Seite als [FEHLT: …] markiert)

- Preise, Hauscocktails, Happy-Hour-Zeiten
- Impressum: Firma/Rechtsform, Inhaber, E-Mail, ggf. USt-IdNr.
- Datenschutz: Hoster
- Story-Texte sind ein DFA-Entwurf – mit den Betreibern abstimmen
