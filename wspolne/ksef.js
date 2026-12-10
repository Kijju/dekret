/* Odczyt faktury KSeF (FA(3)) z pliku XML – lokalnie w przeglądarce.
   Wymaga wspolne/kwoty.js (naGrosze). */

/**
 * @param {File} plik
 * @returns {Promise<object>} { numer, data, nipSprzedawcy, sprzedawca, nipNabywcy, nabywca,
 *          netto, vat, brutto (grosze), pozycje: [{opis, netto}], dodatkowe: [{klucz, wartosc}], tresc }
 */
async function wczytajFaktureKSeF(plik) {
  const doc = new DOMParser().parseFromString(await plik.text(), "application/xml");
  if (doc.getElementsByTagName("parsererror").length) throw new Error("To nie jest poprawny plik XML.");

  const wszystkie = (el, n) => [...el.getElementsByTagNameNS("*", n)];
  const tekst = (el, n) => {
    const x = el && el.getElementsByTagNameNS("*", n)[0];
    return x ? x.textContent.trim() : "";
  };

  const fa = wszystkie(doc, "Fa")[0];
  if (!fa) throw new Error("Brak sekcji <Fa> – to nie jest faktura FA(3) z KSeF.");

  // sumy po stawkach: P_13_1, P_13_2, ... (netto) i P_14_1, ... (VAT)
  const sumuj = re => [...fa.children].filter(c => re.test(c.localName))
    .reduce((a, c) => a + (naGrosze(c.textContent) || 0), 0);

  const p1 = wszystkie(doc, "Podmiot1")[0];
  const p2 = wszystkie(doc, "Podmiot2")[0];

  const f = {
    numer: tekst(fa, "P_2"),
    data: tekst(fa, "P_1"),
    nipSprzedawcy: tekst(p1, "NIP"),
    sprzedawca: tekst(p1, "Nazwa"),
    nipNabywcy: tekst(p2, "NIP"),
    nabywca: tekst(p2, "Nazwa"),
    netto: sumuj(/^P_13_\d+$/),
    vat: sumuj(/^P_14_\d+$/),
    brutto: naGrosze(tekst(fa, "P_15")),
    pozycje: wszystkie(fa, "FaWiersz").map(w => ({ opis: tekst(w, "P_7"), netto: naGrosze(tekst(w, "P_11")) })),
    dodatkowe: wszystkie(fa, "DodatkowyOpis").map(d => ({ klucz: tekst(d, "Klucz"), wartosc: tekst(d, "Wartosc") })),
    tresc: doc.documentElement.textContent,
  };
  f.bruttoZgodne = f.brutto == null || f.brutto === f.netto + f.vat;
  return f;
}
