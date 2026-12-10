# Dekret – kalkulatory księgowe

Statyczna strona (GitHub Pages) z kalkulatorami dekretów dla typowych dokumentów.
Wszystko działa w przeglądarce, a dane faktur nie są nigdzie wysyłane.

## Kalkulatory

| Ścieżka | Opis |
|---|---|
| `leasing/` | Rata leasingu operacyjnego samochodu osobowego: VAT 50%/100%, limit 100/150/225 tys. zł, KUP i NKUP. Wczytuje XML faktury z KSeF (FA(3)). |

### Leasing – zasady wyliczenia

1. VAT odliczany w podanym procencie (50% przy użytku mieszanym, 100% tylko w działalności).
2. Nieodliczony VAT powiększa koszt i jest dzielony proporcjonalnie między kapitał i odsetki.
3. Odsetki (z nieodliczonym VAT) są w całości KUP.
4. Kapitał (z nieodliczonym VAT) jest KUP w proporcji `limit / wartość samochodu`, a reszta to NKUP.
5. Opłata wstępna w całości jest kapitałem, a „inna opłata” w całości KUP.

## Struktura

```
index.html          menu z listą kalkulatorów
leasing/            kalkulator raty leasingu
wspolne/
  kwoty.js          kwoty w groszach, zaokrąglenia, formatowanie, eksport CSV/Excel
  ksef.js           odczyt faktury XML FA(3) z KSeF
  styl.css          wspólny wygląd
testy/
  test.js           testy wyliczeń (node testy/test.js)
```

### Dodanie nowego kalkulatora

1. Utwórz folder, np. `samochod-koszty/`, z plikami `index.html` i `<nazwa>.js`.
2. Dołącz w nim `../wspolne/styl.css`, `../wspolne/kwoty.js` i, jeśli potrzeba, `../wspolne/ksef.js`.
3. Wyliczenia trzymaj w czystej funkcji (wejście i wyjście w groszach), żeby dało się ją przetestować w `testy/`.
4. Dodaj kafelek w głównym `index.html`.

## Publikacja (GitHub Pages)

Settings → Pages → **Deploy from a branch** → gałąź `main`, folder `/ (root)` → Save.
Adres strony: `https://kijju.github.io/dekret/`

Kalkulatory pomocnicze – nie zastępują decyzji księgowego.

### Wersjonowanie plików

Linki do `.js` i `.css` mają dopisek `?v=RRRRMMDDGGMM`. Po każdej zmianie podbij ten numer,
żeby przeglądarki pobrały nową wersję zamiast starej z pamięci podręcznej.
