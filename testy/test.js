// Testy wyliczeń: node testy/test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const zaladuj = p => (0, eval)(fs.readFileSync(path.join(__dirname, "..", p), "utf8"));
zaladuj("wspolne/kwoty.js");
// globalne funkcje z plików (deklaracje function trafiają do zakresu globalnego przez indirect eval)
zaladuj("leasing/leasing.js");

let ok = 0;
function test(nazwa, fn) { fn(); ok++; console.log("✓", nazwa); }

test("parsowanie i formatowanie kwot", () => {
  assert.strictEqual(naGrosze("1 234,56"), 123456);
  assert.strictEqual(naGrosze("-12,34"), -1234);
  assert.strictEqual(naGrosze("12,5"), 1250);
  assert.strictEqual(naGrosze("abc"), null);
  assert.strictEqual(zlEksport(369000), "3690,00");
  assert.strictEqual(naProcent("45,45%"), 0.4545);
  assert.strictEqual(naProcent("0"), null);
  assert.strictEqual(naProcent("120"), null);
});

test("leasing – przykładowa rata (netto 3000, VAT 690, kapitał 2500, VAT 50%, 45,45%)", () => {
  // VAT 50% = 345,00; nieodliczony 345,00 dzielony 500:2500 -> 57,50 / 287,50
  // odsetki 500 + 57,50 = 557,50 (KUP); kapitał 2500 + 287,50 = 2787,50 -> KUP 45,45% = 1266,92, NKUP 1520,58
  const r = obliczLeasing({ netto: 300000, vat: 69000, kapital: 250000, rodzaj: "rata",
                            odliczenie: 0.5, proporcja: 0.4545 });
  assert.deepStrictEqual([r.vatOdl, r.odsKoszt, r.kapKup, r.kapNkup], [34500, 55750, 126692, 152058]);
  assert.strictEqual(r.vatOdl + r.odsKoszt + r.kapKup + r.kapNkup, r.brutto);
});

test("leasing – proporcja z wartości samochodu (100 000 / 220 000)", () => {
  const r = obliczLeasing({ netto: 300000, vat: 69000, kapital: 250000, rodzaj: "rata",
                            odliczenie: 0.5, proporcja: 100000 / 220000 });
  assert.strictEqual(r.kapKup, 126705);   // 2787,50 × 45,4545...% = 1267,05
});

test("leasing – opłata wstępna, VAT 100%", () => {
  const r = obliczLeasing({ netto: 3000000, vat: 690000, kapital: 0, rodzaj: "wstepna",
                            odliczenie: 1, proporcja: 0.5 });
  assert.deepStrictEqual([r.vatOdl, r.kapKup, r.kapNkup, r.odsKoszt], [690000, 1500000, 1500000, 0]);
});

test("leasing – faktura korygująca (kwoty ujemne) bilansuje się", () => {
  const r = obliczLeasing({ netto: -10000, vat: -2300, kapital: -8000, rodzaj: "rata",
                            odliczenie: 0.5, proporcja: 0.4545 });
  assert.strictEqual(r.vatOdl + r.odsKoszt + r.kapKup + r.kapNkup, r.brutto);
});

test("leasing – bilansuje się dla 10 000 losowych faktur", () => {
  for (let i = 0; i < 10000; i++) {
    const netto = 1 + Math.floor(Math.random() * 5000000);
    const vat = Math.round(netto * 0.23);
    const kapital = Math.floor(Math.random() * (netto + 1));
    const r = obliczLeasing({ netto, vat, kapital, rodzaj: "rata",
                              odliczenie: [0, 0.5, 1][i % 3], proporcja: Math.random() });
    assert.strictEqual(r.vatOdl + r.odsKoszt + r.kapKup + r.kapNkup, r.brutto);
  }
});

console.log(`\n${ok} testów OK`);
