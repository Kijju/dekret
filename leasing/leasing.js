/* Kalkulator: rata leasingu operacyjnego samochodu osobowego.
   Wymaga: ../wspolne/kwoty.js, ../wspolne/ksef.js */

/* ======================= wyliczenie (czysta funkcja, grosze) ======================= */

/**
 * p: { netto, vat, kapital (grosze), rodzaj: "rata"|"wstepna"|"inna",
 *      odliczenie (0..1), proporcja (0..1) }
 */
function obliczLeasing(p) {
  let kapital, odsetki;
  if (p.rodzaj === "rata")         { kapital = p.kapital; odsetki = p.netto - p.kapital; }
  else if (p.rodzaj === "wstepna") { kapital = p.netto;   odsetki = 0; }
  else                             { kapital = 0;         odsetki = p.netto; }

  const vatOdl = zaokr(p.vat * p.odliczenie);
  const vatNie = p.vat - vatOdl;
  const vatNieOds = p.netto ? zaokr(vatNie * odsetki / p.netto) : 0;
  const vatNieKap = vatNie - vatNieOds;               // kapitał bierze resztę groszy

  const odsKoszt = odsetki + vatNieOds;
  const kapKoszt = kapital + vatNieKap;
  const kapKup  = zaokr(kapKoszt * p.proporcja);
  const kapNkup = kapKoszt - kapKup;

  return { kapital, odsetki, vatOdl, vatNie, odsKoszt, kapKoszt, kapKup, kapNkup,
           kup: odsKoszt + kapKup, nkup: kapNkup, brutto: p.netto + p.vat };
}

/* ======================= interfejs ======================= */

if (typeof document !== "undefined") (() => {
  const $ = id => document.getElementById(id);
  const POLA = ["numer","data","sprzedawca","netto","vat","rodzaj","kapital","opis","limit","sposob",
                "wartosc","proc","odlicz","kVat","kOds","kKapKup","kKapNkup","kRoz"];
  const POLA_UMOWY = ["opis","limit","sposob","wartosc","proc","odlicz","kVat","kOds","kKapKup","kKapNkup","kRoz"];
  const KLUCZ_UMOWY = "dekret.leasing.umowy", KLUCZ_STANU = "dekret.leasing.stan";
  let dekret = null;

  function proporcja() {
    const limit = +$("limit").value;
    if (!limit) return { v: 1, opis: "100% (bez limitu)" };
    if ($("sposob").value === "proc") {
      const v = naProcent($("proc").value);           // "45,45" lub "45,45%" -> 0.4545
      if (v == null) return { err: "Podaj proporcję KUP w % (większą od 0, najwyżej 100), np. 45,45." };
      return { v, opis: String(+(v * 100).toFixed(4)).replace(".", ",") + "%" };
    }
    const w = naGrosze($("wartosc").value);
    if (w == null || w <= 0) return { err: "Podaj wartość samochodu." };
    const v = Math.min(1, (limit * 100) / w);
    return { v, opis: (v * 100).toFixed(2).replace(".", ",") + "% (" + zl(limit * 100) + " / " + zl(w) + ")" };
  }

  function przelicz() {
    const rata = $("rodzaj").value === "rata";
    const bezLimitu = $("limit").value === "0";
    $("boxKapital").classList.toggle("hidden", !rata);
    $("boxOdsetki").classList.toggle("hidden", !rata);
    $("boxSposob").classList.toggle("hidden", bezLimitu);
    $("boxWartosc").classList.toggle("hidden", bezLimitu || $("sposob").value !== "wartosc");
    $("boxProc").classList.toggle("hidden", bezLimitu || $("sposob").value !== "proc");

    const netto = naGrosze($("netto").value), vat = naGrosze($("vat").value);
    const kapital = naGrosze($("kapital").value);
    $("brutto").value = netto != null && vat != null ? zlPole(netto + vat) : "";
    $("odsetki").value = rata && netto != null && kapital != null ? zlPole(netto - kapital) : "";

    const bledy = [];
    if (netto == null) bledy.push("Podaj netto faktury.");
    if (vat == null) bledy.push("Podaj VAT faktury.");
    if (rata) {
      if (kapital == null) bledy.push("Podaj część kapitałową netto.");
      else if (netto != null && (Math.sign(kapital) * Math.sign(netto) < 0 || Math.abs(kapital) > Math.abs(netto)))
        bledy.push("Część kapitałowa nie może przekraczać netto faktury.");
    }
    const prop = proporcja();
    if (prop.err) bledy.push(prop.err);

    pokaz(bledy, netto, vat, kapital, prop);
    pamiec.zapisz(KLUCZ_STANU, Object.fromEntries(POLA.map(k => [k, $(k).value])));
  }

  function pokaz(bledy, netto, vat, kapital, prop) {
    const kom = $("komunikat"), tab = $("tabela"), sum = $("podsumowanie");
    if (bledy.length) {
      kom.innerHTML = `<div class="msg warn">${bledy.join("<br>")}</div>`;
      tab.classList.add("hidden"); sum.classList.add("hidden");
      $("kopiuj").disabled = $("csv").disabled = true; dekret = null; return;
    }
    const r = obliczLeasing({ netto, vat, kapital, rodzaj: $("rodzaj").value,
                              odliczenie: +$("odlicz").value / 100, proporcja: prop.v });

    const opis = [$("opis").value.trim(), $("numer").value.trim()].filter(Boolean).join(" – ");
    const sfx = opis ? " – " + opis : "";
    const rata = $("rodzaj").value === "rata";
    const zapisy = [
      ["Wn", $("kVat").value,     r.vatOdl,   `VAT ${$("odlicz").value}%${sfx}`],
      ["Wn", $("kOds").value,     r.odsKoszt, (rata ? "Odsetki (KUP)" : "Opłata (KUP)") + sfx],
      ["Wn", $("kKapKup").value,  r.kapKup,   `Kapitał KUP ${prop.opis}${sfx}`],
      ["Wn", $("kKapNkup").value, r.kapNkup,  `Kapitał NKUP${sfx}`],
      ["Ma", $("kRoz").value,     r.brutto,   ($("sprzedawca").value.trim() || "Leasingodawca") + sfx],
    ].filter(z => z[2] !== 0);

    const wn = zapisy.filter(z => z[0] === "Wn").reduce((a, z) => a + z[2], 0);
    const ma = zapisy.filter(z => z[0] === "Ma").reduce((a, z) => a + z[2], 0);

    tab.querySelector("tbody").innerHTML = zapisy.map(z =>
      `<tr><td>${z[0]}</td><td>${esc(z[1])}</td><td class="kw">${z[0] === "Wn" ? zl(z[2]) : ""}</td>` +
      `<td class="kw">${z[0] === "Ma" ? zl(z[2]) : ""}</td><td>${esc(z[3])}</td></tr>`).join("");
    $("sumWn").textContent = zl(wn); $("sumMa").textContent = zl(ma);

    kom.innerHTML = wn === ma
      ? `<div class="msg ok">Dekret bilansuje się: Wn = Ma = ${zl(wn)} zł</div>`
      : `<div class="msg err">Dekret się nie bilansuje: Wn ${zl(wn)} ≠ Ma ${zl(ma)}</div>`;

    sum.innerHTML = [
      ["VAT do odliczenia", r.vatOdl], ["VAT nieodliczony (w koszt)", r.vatNie],
      ["Koszty KUP razem", r.kup], ["NKUP", r.nkup],
      ["Odsetki netto", r.odsetki], ["Kapitał netto", r.kapital],
    ].map(([t, v]) => `<div><span>${t}</span><b>${zl(v)}</b></div>`).join("");

    tab.classList.remove("hidden"); sum.classList.remove("hidden");
    $("kopiuj").disabled = $("csv").disabled = wn !== ma;
    dekret = zapisy;
  }

  /* ---- eksport ---- */
  $("kopiuj").onclick = () => kopiujDoExcela(dekret, $("kopiuj"));
  $("csv").onclick = () => pobierzCsv(dekret, "dekret_" + ($("numer").value || "leasing") + ".csv",
                                      { numer: $("numer").value, data: $("data").value });

  /* ---- XML z KSeF ---- */
  $("xml").onchange = async e => {
    const plik = e.target.files[0]; if (!plik) return;
    let f;
    try { f = await wczytajFaktureKSeF(plik); } catch (err) { return alert(err.message); }
    $("numer").value = f.numer;
    $("data").value = f.data;
    $("sprzedawca").value = f.sprzedawca;
    $("netto").value = zlPole(f.netto);
    $("vat").value = zlPole(f.vat);
    const box = $("pozycje");
    box.textContent = [...f.pozycje.map(p => "• " + p.opis),
                       ...f.dodatkowe.map(d => d.klucz + ": " + d.wartosc)].join("\n");
    box.classList.toggle("hidden", !box.textContent);
    // dobierz zapisaną umowę po numerze umowy występującym w treści faktury
    for (const [nazwa, u] of Object.entries(pamiec.wczytaj(KLUCZ_UMOWY, {}))) {
      const numery = (u.opis || "").match(/[A-Z0-9][A-Z0-9\/\-.]{5,}/gi) || [];
      if (numery.some(n => f.tresc.includes(n))) { wczytajUmowe(nazwa); $("umowa").value = nazwa; break; }
    }
    przelicz();
    if (!f.bruttoZgodne)
      $("komunikat").insertAdjacentHTML("afterbegin",
        `<div class="msg err">Uwaga: w XML netto + VAT ≠ brutto (${zl(f.brutto)}).</div>`);
    $("kapital").focus();
  };

  $("vat23").onclick = e => {
    e.preventDefault();
    const n = naGrosze($("netto").value);
    if (n != null) { $("vat").value = zlPole(zaokr(n * 0.23)); przelicz(); }
  };

  /* ---- zapisane umowy ---- */
  function odswiezListe() {
    const sel = $("umowa"), akt = sel.value;
    sel.innerHTML = '<option value="">— zapisane umowy —</option>' +
      Object.keys(pamiec.wczytaj(KLUCZ_UMOWY, {})).sort().map(n => `<option>${esc(n)}</option>`).join("");
    sel.value = akt;
  }
  function wczytajUmowe(n) {
    const u = pamiec.wczytaj(KLUCZ_UMOWY, {})[n]; if (!u) return;
    POLA_UMOWY.forEach(k => { if (u[k] != null) $(k).value = u[k]; });
  }
  $("zapisz").onclick = () => {
    const n = prompt("Nazwa umowy:", $("opis").value.trim() || "Umowa leasingu");
    if (!n) return;
    const umowy = pamiec.wczytaj(KLUCZ_UMOWY, {});
    umowy[n] = Object.fromEntries(POLA_UMOWY.map(k => [k, $(k).value]));
    pamiec.zapisz(KLUCZ_UMOWY, umowy); odswiezListe(); $("umowa").value = n;
  };
  $("usun").onclick = () => {
    const n = $("umowa").value; if (!n || !confirm(`Usunąć umowę „${n}”?`)) return;
    const umowy = pamiec.wczytaj(KLUCZ_UMOWY, {}); delete umowy[n];
    pamiec.zapisz(KLUCZ_UMOWY, umowy); odswiezListe();
  };
  $("umowa").onchange = e => { wczytajUmowe(e.target.value); przelicz(); };

  /* ---- start ---- */
  const stan = pamiec.wczytaj(KLUCZ_STANU, null);
  if (stan) POLA.forEach(k => { if (stan[k] != null) $(k).value = stan[k]; });
  POLA.forEach(k => { $(k).addEventListener("input", przelicz); $(k).addEventListener("change", przelicz); });
  odswiezListe(); przelicz();
})();
