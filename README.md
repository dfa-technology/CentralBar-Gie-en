# Central Bar Gießen – Website

Neue Premium-Website für die Central Bar, Löbers Hof 10, 35390 Gießen (seit 1991).
Erstellt von DFA Technology.

## Aufbau (Mischung aus 11eleven und Hookah Place, Akzent Lila)

1. **Header**: Logo links, Burger in der Mitte (öffnet ein Vollbild-Menü mit großem unscharfem „MENÜ“ und einer Karte), Links rechts.
2. **Hero**:
   - „CENTRAL BAR“ über die volle Breite, vom JS eingepasst
   - eine verteilte Wortzeile darunter
   - der Bilderstreifen mit Logo (4 Drink-Fotos; auf dem Handy als 2×2-Raster)
   - eine Zwei-Zellen-Leiste „Die Karte | Tisch anfragen“
3. **Geschichte** (`#geschichte`): vier Vollbild-Szenen, die beim Scrollen weich ineinander blenden. Die Schrift ist kräftig und hat einen Schatten, es gibt keinen Überspringen-Link.
4. **Philosophie** (`#philosophie`): der echte Text der alten Seite, das Oscar-Wilde-Zitat und der Hinweis für Geschäftskunden mit Link zu CentralTrade (https://www.central-trade.eu/).
5. **Angebot** (`#angebot`): riesige gestapelte Wörter mit Parallax, eine Lila-Karte „Die Karte“, die mitwandert, und ein gezeichneter Kringel, der den Text nicht mehr schneidet.
6. **Karte** (`#karte`): Liste, ohne Fotos.
7. **Fakten**: eine kleine und eine riesige Zeile, nur mit echten Daten, ohne Fotos.
8. **Collage-Zoom / Reservierung** (`#reservieren`): wie in der 11eleven-Aufnahme. Das Salon-Video sitzt in der Mitte, 6 Fotos liegen darum (blau, leuchter, martini, blumen, tresen, coupe). Die ganze Collage zoomt samt Text „Tisch anfragen“ von 40 % auf Vollbild. Danach schiebt sich der Footer darüber.
9. **Footer** (`#kontakt`), in Lila:
   - Theken-Banner mit Logo
   - Schriftzug
   - Zeilen nach dem Muster Label – Linie – Wert
   - DFA-Signatur
10. **Handy-Leiste**: unten fest „Anrufen | Karte | Route“. Sie erscheint nach dem Hero und verschwindet am Footer und bei offenem Menü.

**Fotos:**

| Stelle | Fotos |
|---|---|
| Hero-Kacheln (`media/tiles/drink-*.webp`) | tiki, martini, coupe, gruen |
| Geschichte | leuchter, kronleuchter (5.webp), flaschen, lampen |
| Collage | Mitte: salon-Video (3.webp); außen blau, leuchter, martini, blumen, tresen (Theke), coupe |
| Footer-Banner | theke |
| OG-Bild | lounge |

Farben: Lila `#5B2350`, Hover `#7D3270`, Footer bis `#3A1534`, Schrift Blush `#F2CECE`.

## Technik

- Vite, GSAP + ScrollTrigger, Lenis. Lenis läuft nur mit dem Mausrad; auf Touch bleibt das native Scrollen.
- Schriften lokal: Bebas Neue, Inter, Bodoni Moda kursiv.
- Animiert werden nur transform und opacity. Kein mix-blend-mode.
- 4K-Pipeline:
  1. `tools/upscale.py` skaliert die Fotos per KI hoch (OpenCV EDSR x4) nach `source-media/upscaled/`.
  2. `tools/make_media.py` rendert daraus Videos in drei Stufen:

     | Stufe | Auflösung | Bildrate | Wann |
     |---|---|---|---|
     | `4k` | 3840×2160 | 30 fps | Bildschirme ab 2560 physischen Pixeln, ohne Datensparmodus |
     | `hd` | 1920×1080 | 60 fps | Desktop |
     | `m` | 720×1280 | 60 fps | Handy, hochkant |

     Dazu kommen Collage-Bilder (`c-*`) in 900 und 1800 px im Seitenverhältnis ihres Platzes, das Theken-Banner in 1600 und 3200 px, Kacheln, Logo und das OG-Bild. Einzelne Clips: `python3 tools/make_media.py m hd leuchter`.
  3. Das JS wählt die Stufe pro Gerät. Videos laden erst, wenn sie sichtbar werden. Nach neuem Rendern `MV` in `src/main.js` hochzählen, damit Browser keine alten Videos aus dem Cache zeigen.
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

## Offen

- Preise, Hauscocktails, Happy-Hour-Zeiten (auf der Seite als [FEHLT: …] markiert)
- Impressum: Geschäftsführer der CentralBar GmbH fehlt noch (Pflichtangabe)
- Datenschutz: Text des Kunden von der alten Seite; die Abschnitte zu Analyse, Schriftarten und Werbung sind an die neue Seite angepasst. Der allgemeine Cookie-Abschnitt beschreibt noch Cookie-Arten, die die neue Seite nicht setzt.
- Story-Texte sind ein DFA-Entwurf – mit den Betreibern abstimmen
