// Testy wyliczeń: node testy/test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const zaladuj = p => (0, eval)(fs.readFileSync(path.join(__dirname, "..", p), "utf8"));
zaladuj("wspolne/kwoty.js");
// globalne funkcje z plików (deklaracje function trafiają do zakresu globalnego przez indirect eval)
zaladuj("leasing/leasing.js");

let ok = 0;
function test(nazwa, fn) { fn(); ok++; console.log("✓", nazwa); }

test("parsowanie i formatowanie kwot", () => {
  assert.strictEqual(naGrosze("3 883,45"), 388345);
  assert.strictEqual(naGrosze("-170,84"), -17084);
  assert.strictEqual(naGrosze("12,5"), 1250);
  assert.strictEqual(naGrosze("abc"), null);
  assert.strictEqual(zlEksport(519850), "5198,50");
});

test("leasing – faktura BPS SFC/11/04446/26 (VAT 50%, 34,78%)", () => {
  const r = obliczLeasing({ netto: 422642, vat: 97208, kapital: 388345, rodzaj: "rata",
                            odliczenie: 0.5, proporcja: 0.3478 });
  assert.deepStrictEqual([r.vatOdl, r.odsKoszt, r.kapKup, r.kapNkup], [48604, 38241, 150599, 282406]);
  assert.strictEqual(r.vatOdl + r.odsKoszt + r.kapKup + r.kapNkup, r.brutto);
});

test("leasing – proporcja z wartości samochodu daje ten sam wynik", () => {
  const r = obliczLeasing({ netto: 422642, vat: 97208, kapital: 388345, rodzaj: "rata",
                            odliczenie: 0.5, proporcja: 100000 / 287522.71 });
  assert.strictEqual(r.kapKup, 150599);
});

test("leasing – opłata wstępna, VAT 100%", () => {
  const r = obliczLeasing({ netto: 3000000, vat: 690000, kapital: 0, rodzaj: "wstepna",
                            odliczenie: 1, proporcja: 0.5 });
  assert.deepStrictEqual([r.vatOdl, r.kapKup, r.kapNkup, r.odsKoszt], [690000, 1500000, 1500000, 0]);
});

test("leasing – faktura korygująca (kwoty ujemne) bilansuje się", () => {
  const r = obliczLeasing({ netto: -10000, vat: -2300, kapital: -8000, rodzaj: "rata",
                            odliczenie: 0.5, proporcja: 0.3478 });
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
