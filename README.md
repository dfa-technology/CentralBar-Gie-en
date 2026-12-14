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
3. **Geschichte** (`#geschichte`): wie 11eleven. Ein 4K-Film (Gin-Regal und Lüster-Raum, nahtlose Schleife) läuft durch, beim Scrollen wechseln nur die sechs Sätze (aufsteigen, einblenden, ausblenden). Rechts zeigt eine feine Linie den Fortschritt.
4. **Philosophie** (`#philosophie`): der echte Text der alten Seite, das Oscar-Wilde-Zitat und der Hinweis für Geschäftskunden mit Link zu CentralTrade (https://www.central-trade.eu/).
5. **Angebot** (`#angebot`): riesige gestapelte Wörter mit Parallax, eine Lila-Karte „Die Karte“, die mitwandert, und ein gezeichneter Kringel, der den Text nicht mehr schneidet.
6. **Karte** (`#karte`): Liste, ohne Fotos.
7. **Fakten**: eine kleine und eine riesige Zeile, nur mit echten Daten, ohne Fotos.
8. **Collage-Zoom / Tisch anfragen** (`#reservieren`): wie in der 11eleven-Aufnahme. In der Mitte steht ein ruhiges 4K-Standbild (Leselampen, ohne Comic-Bild), 6 Fotos liegen darum. Die ganze Collage zoomt samt Text auf Vollbild.
8b. **Reservierungsanfrage** (`#anfrage`): schiebt sich über das Bild. Formular → `public/reservierung.php` → E-Mail an info@centralbargiessen.de (Reply-To = Gast). Schutz: Honeypot, Mindestzeit, max. 5 Anfragen pro IP und Stunde. Ohne JavaScript leitet es zurück auf `/?anfrage=ok`. Schlägt es fehl, bietet die Seite eine vorausgefüllte E-Mail an.
9. **Footer** (`#kontakt`), in Lila:
   - Theken-Banner mit Logo
   - Schriftzug
   - Zeilen nach dem Muster Label – Linie – Wert
   - DFA-Signatur
10. **Handy-Leiste**: unten fest „Anrufen | Anfrage | Karte | Route“. Sie erscheint nach dem Hero und verschwindet am Footer und bei offenem Menü.

**Fotos:**

| Stelle | Fotos |
|---|---|
| Hero-Kacheln (`media/tiles/drink-*.webp`) | tiki, martini, coupe, gruen |
| Geschichte (Film) | gin (Anhang des Kunden), Lüster-Raum (5.webp) |
| Collage | Mitte: leselampen (Standbild); außen blau, leuchter, flaschen, blumen, lounge, regalseite |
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

     Dazu kommen Collage-Bilder (`c-*`) in 900 und 1800 px im Seitenverhältnis ihres Platzes, das Theken-Banner in 1600 und 3200 px, Kacheln, Logo und das OG-Bild. Nur den Film: `python3 tools/make_media.py m hd 4k story`.
  3. Das JS wählt die Stufe pro Gerät. Videos laden erst, wenn sie sichtbar werden. Nach neuem Rendern `MV` in `src/main.js` hochzählen, damit Browser keine alten Videos aus dem Cache zeigen.
- Keine Tracking-Cookies, keine eingebetteten Karten (Maps nur als Link).

## Reservierungs-Mail auf dem Hosting

- Läuft mit PHP `mail()` (Hostinger: ja). Absender ist automatisch `website@<domain>`. Für gute Zustellung sollte die Domain beim Hoster liegen (SPF/DKIM). Sonst trägt man in `reservierung.php` bei `ABSENDER` eine echte Adresse der Domain ein.
- Nach dem Livegang einmal eine Test-Anfrage senden und prüfen, ob sie bei info@centralbargiessen.de ankommt (auch im Spam-Ordner nachsehen).

## Befehle

```bash
npm install
npm run dev
npm run build
pip install "opencv-contrib-python-headless<5"
python3 tools/upscale.py EDSR_x4.pb      # Modell: github.com/Saafke/EDSR_Tensorflow
python3 tools/make_media.py img m hd 4k   # oder nur den Film: m hd 4k story
node tools/qa_check.mjs http://localhost:4173/
```

## Offen

- Preise, Hauscocktails, Happy-Hour-Zeiten (auf der Seite als [FEHLT: …] markiert)
- Impressum: Geschäftsführer der CentralBar GmbH fehlt noch (Pflichtangabe)
- Datenschutz: Text des Kunden von der alten Seite; die Abschnitte zu Analyse, Schriftarten und Werbung sind an die neue Seite angepasst. Der Cookie-Abschnitt sagt jetzt, dass keine Cookies gesetzt werden.
- Story-Texte sind ein DFA-Entwurf – mit den Betreibern abstimmen
