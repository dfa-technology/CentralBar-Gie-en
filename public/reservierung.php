<?php
/**
 * Reservierungsanfrage der Website -> E-Mail an die Central Bar.
 * Läuft auf jedem PHP-Hosting mit mail() (z. B. Hostinger). Keine Datenbank, nichts wird gespeichert.
 * Schutz: Honeypot-Feld, Mindest-Ausfüllzeit, Begrenzung pro IP, keine Zeilenumbrüche in Kopfzeilen.
 */

const EMPFAENGER = 'info@centralbargiessen.de';
// Absender muss eine Adresse der eigenen Domain sein, sonst landet die Mail oft im Spam.
// Leer lassen = automatisch "website@<domain der seite>".
const ABSENDER = '';
const MAX_PRO_STUNDE = 5;

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

function antwort(int $code, array $daten): void
{
    $html = stripos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') === false;
    if ($html) { // Formular ohne JavaScript: zurück zur Seite
        header('Content-Type: text/html; charset=utf-8', true);
        header('Location: /?anfrage=' . (!empty($daten['ok']) ? 'ok' : 'fehler') . '#anfrage', true, 303);
        exit;
    }
    http_response_code($code);
    echo json_encode($daten, JSON_UNESCAPED_UNICODE);
    exit;
}

function feld(string $name, int $max): string
{
    $v = trim((string)($_POST[$name] ?? ''));
    $v = preg_replace('/[\x00-\x09\x0B\x0C\x0E-\x1F\x7F]/u', '', $v) ?? '';
    return mb_substr($v, 0, $max, 'UTF-8');
}

function einzeilig(string $v): string
{
    return trim(preg_replace('/[\r\n]+/', ' ', $v) ?? '');
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    antwort(405, ['ok' => false, 'error' => 'method']);
}

// Bots: verstecktes Feld ausgefüllt oder Formular in unter 3 Sekunden abgeschickt -> still "ok"
$t = (int)($_POST['t'] ?? 0);
if (($_POST['website'] ?? '') !== '' || ($t > 0 && (microtime(true) * 1000 - $t) < 3000)) {
    antwort(200, ['ok' => true]);
}

// Begrenzung pro IP (Zähler als Datei im Temp-Ordner, nur gehashte IP)
$ip = $_SERVER['REMOTE_ADDR'] ?? 'x';
$zaehler = sys_get_temp_dir() . '/cb-res-' . hash('sha256', $ip . __FILE__);
$jetzt = time();
$zeiten = array_filter(
    (array)json_decode((string)@file_get_contents($zaehler), true),
    fn($z) => is_int($z) && $z > $jetzt - 3600
);
if (count($zeiten) >= MAX_PRO_STUNDE) {
    antwort(429, ['ok' => false, 'error' => 'limit']);
}

$name      = einzeilig(feld('name', 80));
$email     = einzeilig(feld('email', 120));
$telefon   = einzeilig(feld('telefon', 40));
$datum     = feld('datum', 10);
$uhrzeit   = feld('uhrzeit', 5);
$personen  = feld('personen', 3);
$nachricht = feld('nachricht', 1500);
$ok_ds     = ($_POST['datenschutz'] ?? '') === 'ja';

$fehler = [];
if ($name === '') $fehler[] = 'name';
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) $fehler[] = 'email';
$d = DateTime::createFromFormat('!Y-m-d', $datum, new DateTimeZone('Europe/Berlin'));
$heute = new DateTime('today', new DateTimeZone('Europe/Berlin'));
if (!$d || $d->format('Y-m-d') !== $datum || $d < $heute) $fehler[] = 'datum';
if (!preg_match('/^([01]\d|2[0-3]):[03]0$/', $uhrzeit)) $fehler[] = 'uhrzeit';
if (!preg_match('/^(1[0-2]|[1-9]|13\+)$/', $personen)) $fehler[] = 'personen';
if (!$ok_ds) $fehler[] = 'datenschutz';
if ($fehler) {
    antwort(422, ['ok' => false, 'error' => 'felder', 'felder' => $fehler]);
}

$tage = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
$datum_de = $tage[(int)$d->format('w')] . ', ' . $d->format('d.m.Y');
$pers_de = $personen === '13+' ? 'mehr als 12' : $personen;

$text = "Neue Reservierungsanfrage über die Website\n"
      . "==========================================\n\n"
      . "Name:      $name\n"
      . "E-Mail:    $email\n"
      . "Telefon:   " . ($telefon !== '' ? $telefon : '–') . "\n"
      . "Datum:     $datum_de\n"
      . "Uhrzeit:   $uhrzeit Uhr\n"
      . "Personen:  $pers_de\n\n"
      . "Nachricht:\n" . ($nachricht !== '' ? $nachricht : '–') . "\n\n"
      . "------------------------------------------\n"
      . "Antworten Sie einfach auf diese E-Mail, die Antwort geht an $email.\n"
      . "Datenschutzhinweis wurde bestätigt am " . (new DateTime('now', new DateTimeZone('Europe/Berlin')))->format('d.m.Y H:i') . " Uhr.\n";

$host = preg_replace('/^www\./', '', strtolower(preg_replace('/[^a-z0-9.\-]/i', '', $_SERVER['HTTP_HOST'] ?? 'centralbargiessen.de')));
$absender = ABSENDER !== '' ? ABSENDER : 'website@' . $host;
$betreff = "Reservierungsanfrage: $name – $datum_de, $uhrzeit Uhr, $pers_de Pers.";

$kopf = [
    'From: ' . mb_encode_mimeheader('Central Bar Website', 'UTF-8') . " <$absender>",
    'Reply-To: ' . mb_encode_mimeheader($name, 'UTF-8') . " <$email>",
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
    'X-Mailer: centralbar-website',
];

$gesendet = mail(
    EMPFAENGER,
    mb_encode_mimeheader($betreff, 'UTF-8'),
    $text,
    implode("\r\n", $kopf),
    '-f' . $absender
);

if (!$gesendet) {
    antwort(500, ['ok' => false, 'error' => 'mail']);
}

$zeiten[] = $jetzt;
@file_put_contents($zaehler, json_encode(array_values($zeiten)), LOCK_EX);
antwort(200, ['ok' => true]);
