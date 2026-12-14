// Alle Fakten an einer Stelle. Quelle: Google-Unternehmensprofil (Stand 14.12.2026).
// Was mit [FEHLT: …] markiert ist, muss vom Kunden kommen – nicht erfinden.

export const bar = {
  name: "Central Bar",
  city: "Gießen",
  since: 1991,
  street: "Löbers Hof 10",
  zip: "35390",
  phone: "0641 9845337",
  phoneHref: "tel:+496419845337",
  email: "[FEHLT: E-Mail-Adresse]",
  instagram: "[FEHLT: Instagram-Profil]",
  rating: "4,6",
  reviews: 297,
  priceRange: "10–20 €",
  mapsUrl: "https://www.google.com/maps/search/?api=1&query=Central+Bar+L%C3%B6bers+Hof+10+35390+Gie%C3%9Fen",
  happyHour: "[FEHLT: Happy-Hour-Zeiten]",
};

// 0 = Sonntag … 6 = Samstag. close > 24 heißt: nach Mitternacht.
export const hours = [
  { day: "Sonntag", open: 16, close: 25 },
  { day: "Montag", open: 16, close: 25 },
  { day: "Dienstag", open: 16, close: 25 },
  { day: "Mittwoch", open: 16, close: 25 },
  { day: "Donnerstag", open: 16, close: 25 },
  { day: "Freitag", open: 16, close: 26 },
  { day: "Samstag", open: 16, close: 26 },
];

export const fmt = (h) => `${String(h % 24).padStart(2, "0")}:00`;
