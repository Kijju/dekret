/* Wspólne funkcje kwot. Wszystkie wyliczenia w groszach (liczby całkowite),
   żeby uniknąć błędów zaokrągleń liczb zmiennoprzecinkowych. */

/** "1 234,56" / "-12,34" / "1234.56" -> grosze (123456); niepoprawne / puste -> null */
function naGrosze(t) {
  if (t == null) return null;
  t = String(t).replace(/[\s ]/g, "").replace(",", ".");
  if (t === "" || !/^-?\d+(\.\d{1,2})?$/.test(t)) return null;
  const [c, u = ""] = t.replace("-", "").split(".");
  const g = parseInt(c, 10) * 100 + parseInt((u + "00").slice(0, 2), 10);
  return t.startsWith("-") ? -g : g;
}

/** grosze -> "1 234,56" (spacja nierozdzielająca między tysiącami) */
function zl(g) {
  const s = g < 0 ? "-" : "", a = Math.abs(g);
  const c = Math.floor(a / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return s + c + "," + String(a % 100).padStart(2, "0");
}

/** grosze -> "1 234,56" ze zwykłą spacją (do pól formularza) */
function zlPole(g) { return zl(g).replace(/ /g, " "); }

/** grosze -> "1234,56" bez spacji (do CSV / Excela) */
function zlEksport(g) { return zl(g).replace(/ /g, ""); }

/** "45,5" / "45,45%" / "45.4545" -> ułamek 0..1 (np. 0.4545); niepoprawne -> null */
function naProcent(t) {
  if (t == null) return null;
  t = String(t).replace(/[\s\u00a0%]/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(t)) return null;
  const v = parseFloat(t) / 100;
  return v > 0 && v <= 1 ? v : null;
}

/** zaokrąglenie połówkowe od zera, do pełnego grosza */
function zaokr(x) {
  return Math.sign(x) * Math.floor(Math.abs(x) + 0.5 + 1e-9);
}

/** ucieczka znaków HTML */
function esc(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

/** zapisy: [[strona, konto, grosze, opis], ...] -> tekst z tabulatorami do wklejenia w Excelu */
async function kopiujDoExcela(zapisy, przycisk) {
  const txt = ["Strona\tKonto\tKwota\tOpis",
    ...zapisy.map(z => [z[0], z[1], zlEksport(z[2]), z[3]].join("\t"))].join("\n");
  try {
    await navigator.clipboard.writeText(txt);
    if (przycisk) {
      const stary = przycisk.textContent;
      przycisk.textContent = "Skopiowano ✓";
      setTimeout(() => (przycisk.textContent = stary), 1500);
    }
  } catch {
    prompt("Skopiuj ręcznie:", txt);
  }
}

/** zapisy -> plik CSV (średnik, BOM dla Excela) */
function pobierzCsv(zapisy, nazwaPliku, meta = {}) {
  const q = s => '"' + String(s ?? "").replace(/"/g, '""') + '"';
  const rows = [["numer_faktury", "data", "strona", "konto", "kwota", "opis"],
    ...zapisy.map(z => [meta.numer, meta.data, z[0], z[1], zlEksport(z[2]), z[3]])];
  const blob = new Blob(["﻿" + rows.map(r => r.map(q).join(";")).join("\r\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nazwaPliku.replace(/[^\w.-]+/g, "_");
  a.click();
  URL.revokeObjectURL(a.href);
}

/** proste zapisywanie w localStorage (przeglądarka może je blokować – wtedy po cichu nic) */
const pamiec = {
  wczytaj(klucz, domyslna) {
    try { return JSON.parse(localStorage.getItem(klucz)) ?? domyslna; } catch { return domyslna; }
  },
  zapisz(klucz, wartosc) {
    try { localStorage.setItem(klucz, JSON.stringify(wartosc)); } catch {}
  },
};
