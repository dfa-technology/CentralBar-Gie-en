#!/usr/bin/env python3
"""Legt die Unterseiten an (Philosophie, Karte, Kontakt, Impressum, Datenschutz, 404).
Danach werden die HTML-Dateien direkt gepflegt – dieses Skript nur bei Neuaufbau erneut laufen lassen."""
from pathlib import Path
from head import head

ROOT = Path(__file__).resolve().parent.parent
F = lambda t: f'<span class="fehlt">[FEHLT: {t}]</span>'

def page(path, title, desc, active, body, robots=""):
    extra = '\n  <meta name="robots" content="noindex">' if robots else ""
    html = head(title, desc, path, extra) + f"\n<!--@header-->\n<main id=\"inhalt\">\n{body}\n</main>\n<!--@footer-->\n</body>\n</html>\n"
    out = ROOT / (path.strip("/") + "/index.html" if path != "/404.html" else "404.html")
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    print("geschrieben:", out.relative_to(ROOT))

# ---------------- Impressum ----------------
page("/impressum/", "Impressum – Central Bar Gießen", "Impressum der Central Bar Gießen.", None, f'''
  <section class="legal">
    <h1>Impressum</h1>
    <div>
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
  <section class="legal">
    <h1>Datenschutz</h1>
    <div>
      <p class="notice">Entwurf – vor dem Livegang rechtlich prüfen und mit Hoster-Angaben vervollständigen.</p>
      <h2>1. Verantwortlicher</h2>
      <p>{F("Firmenname, Inhaber")}, Löbers Hof 10, 35390 Gießen, Telefon 0641 9845337, E-Mail {F("E-Mail-Adresse")}.</p>
      <h2>2. Hosting und Server-Logfiles</h2>
      <p>Diese Website wird bei {F("Hoster, Anschrift")} betrieben. Beim Aufruf werden technisch notwendige Daten (IP-Adresse, Datum und Uhrzeit, aufgerufene Seite, Browsertyp) in Server-Logfiles verarbeitet. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO; unser berechtigtes Interesse liegt im sicheren und stabilen Betrieb der Website. Die Logfiles werden nach {F("Speicherdauer")} gelöscht.</p>
      <h2>3. Lokale Speicherung</h2>
      <p>Wir speichern in Ihrem Browser (Session Storage) nur, ob Sie die Videos pausiert haben. Es werden keine Tracking- oder Werbe-Cookies gesetzt.</p>
      <h2>4. Schriftarten</h2>
      <p>Alle Schriftarten werden lokal von unserem Server geladen. Es findet keine Verbindung zu Google Fonts statt.</p>
      <h2>5. Links zu Google Maps</h2>
      <p>Der Link „Löbers Hof 10“ öffnet Google Maps in einem neuen Fenster. Erst dann werden Daten an Google übertragen; auf dieser Website selbst ist keine Karte eingebunden.</p>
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
      <h1>404</h1>
      <p>Diese Seite hat wohl schon Feierabend. Der Tresen ist aber noch offen.</p>
      <a class="outline-btn" href="/">Zur Startseite</a>
    </div>
  </section>''', robots=True)
