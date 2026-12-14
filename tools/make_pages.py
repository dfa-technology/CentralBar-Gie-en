#!/usr/bin/env python3
"""Legt die Unterseiten an (Philosophie, Karte, Kontakt, Impressum, Datenschutz, 404).
Danach werden die HTML-Dateien direkt gepflegt – dieses Skript nur bei Neuaufbau erneut laufen lassen."""
from pathlib import Path
from head import head

ROOT = Path(__file__).resolve().parent.parent
F = lambda t: f'<span class="fehlt">[FEHLT: {t}]</span>'

def page(path, title, desc, active, body, robots=""):
    extra = '\n  <meta name="robots" content="noindex">' if robots else ""
    html = head(title, desc, path, extra) + f"\n<!--@header{f' active=\"{active}\"' if active else ''}-->\n<main id=\"inhalt\">\n{body}\n</main>\n<!--@footer-->\n</body>\n</html>\n"
    out = ROOT / (path.strip("/") + "/index.html" if path != "/404.html" else "404.html")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print("geschrieben:", out.relative_to(ROOT))

# ---------------- Philosophie ----------------
page("/philosophie/", "Philosophie – Central Bar Gießen",
     "Seit 1991 ein Salon mitten in Gießen: wofür die Central Bar steht – Gastfreundschaft, Handwerk hinter dem Tresen und ein Raum mit Charakter.",
     "philosophie", f'''
  <section class="page-hero">
    <div class="page-hero__bg"><video data-src="/media/video/kronleuchter.mp4" poster="/media/video/kronleuchter.webp" muted loop playsinline preload="none" aria-hidden="true"></video></div>
    <div>
      <span class="kicker">Seit 1991</span>
      <h1 data-hero-title>Philosophie</h1>
      <p data-hero-fade>Eine Bar wird nicht durch die Einrichtung gut, sondern durch die Menschen, die jeden Abend darin stehen. Die Einrichtung hilft trotzdem.</p>
    </div>
  </section>

  <section class="section" aria-label="Unsere Haltung">
    <div class="statement">
      <p data-scrub-words>Wir wollten nie die lauteste Bar der Stadt sein. Sondern die, in der man ankommt, sich setzt und merkt, dass der Abend gerade besser wird.</p>
    </div>
  </section>

  <section class="section section--tight" aria-labelledby="werte-h">
    <h2 id="werte-h" class="h2" data-split style="margin-bottom:clamp(40px,5vw,72px)">Worauf wir achten</h2>
    <div class="values">
      <div class="value" data-reveal>
        <h3>Gastgeber sein</h3>
        <p>Wer reinkommt, wird gesehen. Ob Stammgast seit den Neunzigern oder zum ersten Mal in Gießen – der erste Drink kommt mit einem Lächeln.</p>
      </div>
      <div class="value" data-reveal>
        <h3>Ehrliches Handwerk</h3>
        <p>Gutes Eis, frische Zutaten, saubere Technik. Ein Cocktail ist erst fertig, wenn er so schmeckt, wie wir ihn selbst bestellen würden.</p>
      </div>
      <div class="value" data-reveal>
        <h3>Ein Raum mit Geschichte</h3>
        <p>Lüster, Leder, Kunst an jeder Wand: Der Salon ist über Jahrzehnte gewachsen. Jedes Detail hat seinen Platz, und manches eine Geschichte.</p>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="raum-h">
    <div class="split split--rev">
      <div class="split__media" data-img-reveal>
        <video data-src="/media/video/salon.mp4" poster="/media/video/salon.webp" muted loop playsinline preload="none" aria-hidden="true"></video>
      </div>
      <div class="split__text">
        <span class="kicker">Der Raum</span>
        <h2 id="raum-h" class="h2" data-split>Kristall, Samt und grünes Leder</h2>
        <p class="muted" data-reveal>Unter dem Dachgebälk hängen die Lüster, an den Wänden Drucke von Picasso bis Magritte. Die Sessel sind aus grünem Leder, die Tische aus Marmor, und an der Bücherwand brennen die Bankerlampen.</p>
        <p class="muted" data-reveal>Es ist ein Raum zum Bleiben. Darum gibt es bei uns keine Eile, nur gute Gesellschaft.</p>
      </div>
    </div>
  </section>

  <section class="closer" aria-labelledby="closer-h">
    <div class="closer__bg" data-parallax="0.1"><video data-src="/media/video/bar.mp4" poster="/media/video/bar.webp" muted loop playsinline preload="none" aria-hidden="true"></video></div>
    <h2 id="closer-h" class="h2" data-split>Am besten selbst erleben</h2>
    <div class="closer__ctas" data-reveal><a class="btn" href="/kontakt/" data-magnetic>Anfahrt &amp; Zeiten</a><a class="btn btn--ghost" href="/karte/" data-magnetic>Zur Karte</a></div>
  </section>''')

# ---------------- Karte ----------------
def items(*rows):
    return "\n".join(f'          <li><b>{n}</b><i>{F("Preis")}</i><small>{d}</small></li>' for n, d in rows)

page("/karte/", "Karte – Cocktails, Champagner & Gin | Central Bar Gießen",
     "Die Getränkekarte der Central Bar Gießen: Cocktails, Champagner, Gin, Rum, Whisky und alkoholfreie Drinks. Happy Hour täglich.",
     "karte", f'''
  <section class="page-hero page-hero--short">
    <div class="page-hero__bg"><video data-src="/media/video/regal.mp4" poster="/media/video/regal.webp" muted loop playsinline preload="none" aria-hidden="true"></video></div>
    <div>
      <span class="kicker">Getränke</span>
      <h1 data-hero-title>Die Karte</h1>
      <p data-hero-fade>Ein Auszug aus dem, was hinter dem Tresen steht. Fragen Sie an der Bar nach Empfehlungen – es gibt mehr, als auf eine Seite passt.</p>
    </div>
  </section>

  <section class="section section--tight" aria-label="Getränkekarte">
    <p class="notice">Hinweis für die Abstimmung: Getränke und Preise bitte vom Betreiber bestätigen bzw. ergänzen. Markierte Felder {F("…")} werden vor dem Livegang ersetzt.</p>
    <div class="menu-list">
      <div class="menu-cat" data-reveal>
        <h2>Cocktails</h2>
        <div>
          <p>Klassiker und Hausrezepte, mit frischen Säften und gutem Eis.</p>
          <ul class="menu-items">
{items(("Signature Drink", F("Name und Zutaten")), ("Whiskey Sour", "Bourbon, Zitrone, Zucker, Eiweiß"), ("Mojito", "Weißer Rum, Limette, Minze, Soda"), ("Tropical Hurricane", F("Hausrezept grün im Hurricane-Glas")), ("Blue Lagoon", F("Hausrezept – bitte bestätigen")))}
          </ul>
        </div>
      </div>
      <div class="menu-cat" data-reveal>
        <h2>Champagner</h2>
        <div>
          <p>Für Geburtstage, Jubiläen oder einfach so.</p>
          <ul class="menu-items">
{items(("Moët &amp; Chandon", "Brut Impérial, Flasche"), ("Ruinart Rosé", "Flasche"), ("Dom Pérignon", "Vintage, Flasche"), ("Dom Pérignon Rosé", "Vintage, Flasche"), ("Louis Roederer Cristal", "Flasche"))}
          </ul>
        </div>
      </div>
      <div class="menu-cat" data-reveal>
        <h2>Gin</h2>
        <div>
          <p>Die ganze Rückwand – mit passendem Tonic und Garnitur.</p>
          <ul class="menu-items">
{items(("Gin &amp; Tonic", F("Hausgin und Tonic-Auswahl")), ("Negroni", "Gin, Campari, roter Wermut"), ("Dry Martini", "Gin, trockener Wermut, Olive oder Zeste"))}
          </ul>
        </div>
      </div>
      <div class="menu-cat" data-reveal>
        <h2>Rum &amp; Whisky</h2>
        <div>
          <p>Pur, auf Eis oder im Drink.</p>
          <ul class="menu-items">
{items(("El Dorado 15", "Guyana, 4 cl"), ("Botucal Reserva Exclusiva", "Venezuela, 4 cl"), ("Havana Club", F("Sorte")), ("Whisky", F("Auswahl")))}
          </ul>
        </div>
      </div>
      <div class="menu-cat" data-reveal>
        <h2>Ohne Alkohol</h2>
        <div>
          <p>Mocktails, Softdrinks und Ginger Ale.</p>
          <ul class="menu-items">
{items(("Virgin Cocktail", F("Auswahl")), ("Schweppes Ginger Ale", "0,2 l"), ("Softdrinks", F("Auswahl")))}
          </ul>
        </div>
      </div>
      <div class="menu-cat" data-reveal>
        <h2>Happy Hour</h2>
        <div>
          <p>Ausgewählte Drinks zum Sonderpreis. Zeiten: {F("Happy-Hour-Zeiten")}</p>
        </div>
      </div>
    </div>
  </section>''')

# ---------------- Kontakt ----------------
page("/kontakt/", "Kontakt & Anfahrt – Central Bar Gießen",
     "Central Bar, Löbers Hof 10, 35390 Gießen. Telefon 0641 9845337. Täglich ab 16 Uhr geöffnet, freitags und samstags bis 2 Uhr.",
     "kontakt", '''
  <section class="page-hero page-hero--short">
    <div class="page-hero__bg"><video data-src="/media/video/bibliothek.mp4" poster="/media/video/bibliothek.webp" muted loop playsinline preload="none" aria-hidden="true"></video></div>
    <div>
      <span class="kicker">Besuch planen</span>
      <h1 data-hero-title>Kontakt</h1>
      <p data-hero-fade>Tisch anfragen, Gruppe ankündigen oder einfach vorbeikommen. Am schnellsten erreichen Sie uns telefonisch ab 16 Uhr.</p>
    </div>
  </section>

  <section class="section section--tight" aria-labelledby="k-h">
    <div class="visit">
      <div>
        <h2 id="k-h" class="visit__addr" data-split>Central Bar<br>Löbers Hof 10<br>35390 Gießen</h2>
        <div class="visit__ctas" data-reveal>
          <a class="btn" href="tel:+496419845337" data-magnetic>0641 9845337 anrufen</a>
          <a class="btn btn--ghost" href="https://www.google.com/maps/search/?api=1&query=Central+Bar+L%C3%B6bers+Hof+10+35390+Gie%C3%9Fen" target="_blank" rel="noopener" data-magnetic>Route planen</a>
        </div>
        <p class="muted" data-reveal style="margin-top:32px">Sitzplätze drinnen und draußen. Für größere Gruppen bitte vorher anrufen.</p>
      </div>
      <div data-reveal>
        <span class="kicker">Öffnungszeiten</span>
        <table class="hours" aria-label="Öffnungszeiten">
          <tbody data-hours>
            <tr><th scope="row">Montag – Donnerstag</th><td>16:00 – 01:00 Uhr</td></tr>
            <tr><th scope="row">Freitag – Samstag</th><td>16:00 – 02:00 Uhr</td></tr>
            <tr><th scope="row">Sonntag</th><td>16:00 – 01:00 Uhr</td></tr>
          </tbody>
        </table>
        <p class="status" data-open-status style="margin-top:20px">Täglich ab 16 Uhr</p>
      </div>
    </div>
  </section>

  <section class="section section--tight" aria-label="Karte">
    <div class="map" data-map>
      <div>
        <p>Die Karte wird von Google Maps geladen. Dabei werden Daten an Google übertragen.</p>
        <button class="btn btn--ghost btn--small" type="button" data-map-load>Karte laden</button>
      </div>
    </div>
  </section>''')

# ---------------- Impressum ----------------
page("/impressum/", "Impressum – Central Bar Gießen", "Impressum der Central Bar Gießen.", None, f'''
  <section class="page-hero page-hero--short"><div><h1 data-hero-title>Impressum</h1></div></section>
  <section class="section section--tight">
    <div class="prose">
      <p class="notice">Die Angaben des bisherigen Impressums konnten nicht automatisch übernommen werden. Vor dem Livegang bitte vom Betreiber bestätigen.</p>
      <h2>Angaben gemäß § 5 DDG</h2>
      <p>{F("Firmenname / Rechtsform")}<br>Central Bar<br>Löbers Hof 10<br>35390 Gießen</p>
      <h3>Vertreten durch</h3>
      <p>{F("Inhaber / Geschäftsführer")}</p>
      <h3>Kontakt</h3>
      <p>Telefon: <a href="tel:+496419845337">0641 9845337</a><br>E-Mail: {F("E-Mail-Adresse")}</p>
      <h3>Registereintrag</h3>
      <p>{F("Registergericht und Registernummer, falls vorhanden")}</p>
      <h3>Umsatzsteuer-ID</h3>
      <p>{F("USt-IdNr. gemäß § 27a UStG, falls vorhanden")}</p>
      <h3>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h3>
      <p>{F("Name, Anschrift")}</p>
      <h3>Verbraucherstreitbeilegung</h3>
      <p>Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>
      <h3>Website</h3>
      <p>Gestaltung und Umsetzung: <a href="https://dfa-technology.de/" target="_blank" rel="noopener">DFA Technology</a></p>
    </div>
  </section>''')

# ---------------- Datenschutz ----------------
page("/datenschutz/", "Datenschutz – Central Bar Gießen", "Datenschutzerklärung der Central Bar Gießen.", None, f'''
  <section class="page-hero page-hero--short"><div><h1 data-hero-title>Datenschutz</h1></div></section>
  <section class="section section--tight">
    <div class="prose">
      <p class="notice">Entwurf – vor dem Livegang rechtlich prüfen und mit Hoster-Angaben vervollständigen.</p>
      <h2>1. Verantwortlicher</h2>
      <p>{F("Firmenname, Inhaber")}, Löbers Hof 10, 35390 Gießen, Telefon 0641 9845337, E-Mail {F("E-Mail-Adresse")}.</p>
      <h2>2. Hosting und Server-Logfiles</h2>
      <p>Diese Website wird bei {F("Hoster, Anschrift")} betrieben. Beim Aufruf werden technisch notwendige Daten (IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browsertyp) in Server-Logfiles verarbeitet. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; unser berechtigtes Interesse liegt im sicheren und stabilen Betrieb der Website. Die Logfiles werden nach {F("Speicherdauer")} gelöscht.</p>
      <h2>3. Lokale Speicherung</h2>
      <p>Wir speichern in Ihrem Browser (Local Storage / Session Storage) nur, ob Sie dem Laden externer Karten zugestimmt haben und ob die Startanimation bereits gezeigt wurde. Es werden keine Tracking- oder Werbe-Cookies gesetzt.</p>
      <h2>4. Schriftarten</h2>
      <p>Alle Schriftarten werden lokal von unserem Server geladen. Es findet keine Verbindung zu Google Fonts statt.</p>
      <h2>5. Google Maps</h2>
      <p>Auf der Kontaktseite können Sie eine Karte von Google Maps (Google Ireland Limited, Gordon House, Barrow Street, Dublin 4, Irland) laden. Die Karte wird erst nach Ihrem Klick geladen; dabei werden u. a. Ihre IP-Adresse an Google übertragen, ggf. auch in die USA. Rechtsgrundlage ist Ihre Einwilligung nach Art. 6 Abs. 1 lit. a DSGVO und § 25 Abs. 1 TDDDG. Sie können die Einwilligung jederzeit über „Cookie-Einstellungen“ im Footer widerrufen.</p>
      <h2>6. Kontakt per Telefon oder E-Mail</h2>
      <p>Wenn Sie uns kontaktieren, verarbeiten wir Ihre Angaben zur Bearbeitung der Anfrage (Art. 6 Abs. 1 lit. b bzw. f DSGVO) und löschen sie, sobald sie nicht mehr erforderlich sind.</p>
      <h2>7. Ihre Rechte</h2>
      <p>Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch sowie das Recht, sich bei einer Aufsichtsbehörde zu beschweren – in Hessen beim Hessischen Beauftragten für Datenschutz und Informationsfreiheit.</p>
    </div>
  </section>''')

# ---------------- 404 ----------------
page("/404.html", "Seite nicht gefunden – Central Bar Gießen", "Diese Seite gibt es nicht.", None, '''
  <section class="nf">
    <div>
      <h1 data-hero-title>404</h1>
      <p data-hero-fade>Diese Seite hat wohl schon Feierabend. Der Tresen ist aber noch offen.</p>
      <div class="closer__ctas" data-hero-fade><a class="btn" href="/" data-magnetic>Zur Startseite</a><a class="btn btn--ghost" href="/karte/" data-magnetic>Zur Karte</a></div>
    </div>
  </section>''', robots=True)
