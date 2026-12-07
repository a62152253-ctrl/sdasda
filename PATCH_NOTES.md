# Excalicanvas Studio 2.0 — AI pipeline bugfix

## Zmiany
- Stage 03: odpowiedź tekstowa zamiast planu modyfikacji jest raportowana jako niepowodzenie; treść odpowiedzi pozostaje dostępna w czacie. Jedna dodatkowa próba naprawy formatu, gdy nie jest to prośba o doprecyzowanie.
- Stage 03: prawdziwe potwierdzenie od dostawcy zamiast fikcyjnego sukcesu po 6 sekundach; limit 30 sekund i anulowanie żądania. Prostszy prompt dla typowych nowych diagramów i wykresów.
- Stage 16: wynik stagingu ma status `prepared`. Dopiero silnik canvas potwierdza zapis (`committed`) i pojedynczy krok Undo. Nieudany zapis to `rejected`, anulowanie podglądu to `discarded`.
- Kontrola rewizji przed zapisaniem i przy zatwierdzeniu podglądu; ponowny zapis tego samego wyniku jest blokowany.
- UX: rozdzielenie podglądu, zapisu, odrzucenia i błędu; osobny licznik pominiętych etapów; poprawione raporty inspektora; widoczny błąd w podglądzie.
- Testy regresji dla przygotowanego wyniku, ponownego zapisu i nieaktualnej rewizji.

## Uruchomienie
Ta paczka zawiera źródła, nie gotowy build. Poprzedni `dist/` celowo pominięto, aby nie uruchamiać starego kodu. `storage/auth.sqlite` nie jest dołączona ze względu na prywatność. Zachowaj istniejącą bazę danych na własnym serwerze i wykonaj kopię przed aktualizacją. Nie zastępuj swojej bazy pustą.

```sh
npm ci
npm run typecheck
npm test
npm run build
```

Po zbudowaniu użyj standardowego sposobu uruchomienia projektu. W trybie lokalnym backend można uruchomić przez `php -S 127.0.0.1:8095 router.php`, a frontend deweloperski przez `npm run dev` w drugim terminalu.

## Weryfikacja
- 11 zmodyfikowanych plików TS/TSX przeszło kontrolę składni TypeScript.
- `node --import ./tests/ts-loader.mjs --test tests/resilience_and_security.test.mjs`: 5/5 testów zaliczonych (w tym 2 nowe testy realnego silnika canvas).
- Pełny zestaw testów nie został ukończony: środowisko nie miało pakietów `dompurify`, `zod`, a `npm ci --offline` nie znalazło pakietów w cache. Nie wykonano pełnego typecheck, buildu, testów przeglądarkowych ani połączeń z rzeczywistymi dostawcami AI.
- To poprawka zidentyfikowanych błędów pipeline i statusów, nie pełny redesign UX ani gwarancja bezbłędnej generacji przez każdy model. Zweryfikuj integracje w docelowym środowisku.
