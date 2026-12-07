# GreenCharge: frontend

Aplikacja webowa dla kierowcy samochodu elektrycznego. Pokazuje, jak "zielony" będzie miks energetyczny Wielkiej Brytanii w najbliższych dniach, wskazuje najczystszy moment na ładowanie i pozwala zarezerwować ładowarkę.

- Backend: [green-charge-backend](https://github.com/DawidWy/green-charge-backend). Tam jest opis API i decyzji po stronie serwera.
- Wdrożona aplikacja: https://greenchargeweb25484.z36.web.core.windows.net/

## Stack

| Obszar | Technologia |
|---|---|
| Framework | React 19 + TypeScript, Vite |
| Routing | React Router (ekran rezerwacji ładowany leniwie) |
| Dane z API | TanStack Query + `openapi-fetch` z typami generowanymi z kontraktu OpenAPI backendu |
| Formularze | React Hook Form + Zod |
| Wykresy / kalendarz | Recharts, FullCalendar (widok tygodnia/dnia) |
| Czas | date-fns + `@date-fns/tz` (strefa Europe/London) |
| i18n | i18next (polski i angielski) |
| Testy | Vitest, Testing Library, MSW, jsdom |
| Wdrożenie | Azure Storage (static website), GitHub Actions (OIDC) |

## Uruchomienie lokalnie

Wymagania: Node.js 24 (`.nvmrc`) i [backend](https://github.com/DawidWy/green-charge-backend) uruchomiony na `http://localhost:5080`.

```bash
npm ci
npm run dev        # http://localhost:5173
```

W trybie deweloperskim Vite przekazuje żądania `/api` do backendu, więc CORS ani adresu API nie trzeba konfigurować. Inny adres backendu można ustawić w `.env.local` (wzór w [.env.example](.env.example)):

| Zmienna | Opis |
|---|---|
| `VITE_API_BASE_URL` | Adres API wbudowywany w build produkcyjny. W dev zostaw puste |
| `VITE_API_PROXY_TARGET` | Backend dla proxy w dev (domyślnie `http://localhost:5080`) |

Pozostałe skrypty:

```bash
npm test             # testy (Vitest)
npm run lint         # ESLint
npm run typecheck    # tsc
npm run build        # build produkcyjny do dist/
npm run gen:api      # typy API z openapi/v1.json backendu (z GitHuba)
npm run gen:api:local  # to samo z lokalnego ../green-charge-backend
```

## Ekrany

| Ścieżka | Ekran | Co robi |
|---|---|---|
| `/` | Miks energii | Karty dla dziś, jutra i pojutrza z paskiem udziału paliw, procentem czystej energii i oznaczeniem najczystszego dnia. Pod spodem rozwijana tabela wszystkich paliw i wykres czystej energii co 30 minut z linią "teraz" |
| `/charging-window` | Okno ładowania | Użytkownik wybiera od 1 do 6 h (i opcjonalnie ładowarkę), a dostaje początek, koniec i średni udział czystej energii. Okno jest podświetlone na wykresie prognozy, obok jest przycisk "Zarezerwuj ten termin" |
| `/chargers` | Ładowarki | Lista ładowarek z filtrem po lokalizacji, kalendarz zajętości wybranej ładowarki i formularz rezerwacji |
| `/reservations` | Moje rezerwacje | Zakładki "nadchodzące", "minione" i "anulowane", anulowanie z potwierdzeniem, eksport do `.ics` i CSV |

## Struktura

```
src/
  api/          # klient HTTP, typy (schema.d.ts generowany), hooki TanStack Query, błędy, identyfikator klienta
  pages/        # ekrany (+ testy obok)
  components/   # komponenty UI pogrupowane według ekranów: energy/, chargers/, layout/
  styles/       # wspólne CSS Modules: przycisk, karta, badge, pola formularza, alert
  lib/          # czysta logika: czas UK, formatowanie, reguły formularza rezerwacji, paliwa
  i18n/         # konfiguracja i18next, tłumaczenia pl/en, mapowanie kodów błędów na komunikaty
  theme/        # motyw jasny/ciemny
  hooks/        # małe hooki pomocnicze (media query, aktualny czas, opóźniony loader)
  test/         # MSW: handlery, dane testowe, render z providerami
```

## Najważniejsze decyzje

### React, Vite i statyczny build

React z Vite i TypeScriptem to popularny zestaw z szybkim serwerem deweloperskim. Aplikacja nie potrzebuje SSR, więc buduje się do plików statycznych, które można hostować za darmo. Leżą w Azure Storage: pliki z hashem w nazwie mają cache na rok, a `index.html` przeglądarka pobiera za każdym razem, żeby po wdrożeniu nie odwoływał się do usuniętych plików. Stare pliki są kasowane dopiero po wgraniu nowych.

FullCalendar jest duży, dlatego ekran rezerwacji ładuje się przez lazy loading, dopiero po wejściu na `/chargers`.

### Typy z kontraktu backendu

`src/api/schema.d.ts` jest generowany z `openapi/v1.json` backendu (`npm run gen:api`), a `openapi-fetch` sprawdza ścieżki, parametry i odpowiedzi przy kompilacji. Jeśli backend zmieni kontrakt, `tsc` pokaże każde miejsce, które trzeba poprawić.

### TanStack Query

TanStack Query obsługuje cache, ponawianie, stany ładowania i błędu oraz odświeżanie po zmianach (po rezerwacji odświeżają się kalendarz i lista). Prognoza jest uznawana za aktualną przez 5 minut. Kalendarz ładowarki odpytuje API co minutę, żeby było widać rezerwacje innych osób.

### Czas UK

Dane i doby dotyczą Wielkiej Brytanii, więc aplikacja pokazuje czas Europe/London z etykietą GMT/BST, niezależnie od strefy przeglądarki. Bez tego użytkownik w Polsce widziałby "jutro" przesunięte o godzinę. Okno 01:00-03:00 w dniu zmiany czasu trwa naprawdę 1 h i tak jest pokazane, a okno kończące się o północy kończy się o 24:00, bez przeskoku na następną datę.

### Anonimowy identyfikator

Przeglądarka generuje UUID, zapisuje go w `localStorage` i wysyła w nagłówku `X-Client-Id`, więc "moje rezerwacje" działają bez konta. Backend zwraca tylko aktywne, niezakończone rezerwacje. Minione i anulowane frontend zapamiętuje lokalnie w [reservationHistory.ts](src/api/reservationHistory.ts) i synchronizuje między kartami.

### Błędy

Backend zwraca ProblemDetails z polem `code`. Klient zamienia każdą odpowiedź spoza 2xx i każdy błąd sieci na `ApiError`, a [errorMessage.ts](src/i18n/errorMessage.ts) wybiera komunikat dla tego kodu w bieżącym języku. Dzięki temu zmiana treści komunikatu na backendzie niczego nie psuje. Gdy kod jest nieznany, pokazuje się opis z API.

Przy konflikcie (409) formularz podaje godziny, w których ładowarka jest zajęta, i przycisk "Zarezerwuj od ..." z najbliższym wolnym terminem (`nextFreeStart` z API).

Formularz sprawdza dane już w przeglądarce (Zod): start o pełnej godzinie albo o wpół do, nie w przeszłości, od 1 do 6 h. Backend i tak waliduje wszystko jeszcze raz. Walidacja po stronie klienta jest po to, żeby użytkownik widział błąd od razu.

## Testy

Testy sprawdzają to, co użytkownik widzi i klika. Testy ekranów renderują całą aplikację z routerem, a backend zastępuje [MSW](https://mswjs.io) z prostą bazą w pamięci ([src/test/db.ts](src/test/db.ts)), więc testy sprawdzają też, jakie żądania wysyła frontend.

1. Ekrany i główne scenariusze:
   - Miks energii: trzy dni, odznaka tylko przy najczystszym dniu, oznaczenie niepełnych danych z godziną końca prognozy, komunikat błędu i ponowienie.
   - Okno ładowania: wybrana długość trafia do `hours`, okno przez północ pokazuje obie daty, link "zarezerwuj" przenosi start i długość, wybór ładowarki dodaje `chargerId`.
   - Rezerwacja: przy 409 widać zajęty termin, a przycisk rezerwuje od najbliższego wolnego; formularz wypełnia się z linku z okna ładowania.
   - Moje rezerwacje: anulowana rezerwacja przechodzi do "anulowanych", rezygnacja w oknie dialogowym niczego nie anuluje, przy każdej rezerwacji jest "zielony wynik", a pusta lista ma link do rezerwacji.
2. Czas UK ([time.test.ts](src/lib/time.test.ts)): GMT i BST, doba UK a doba UTC, zakresy przez północ i przez zmianę czasu. Takiego błędu łatwo nie zauważyć, testując ręcznie w jednej strefie i jednej porze roku.
3. Obsługa błędów ([errors.test.ts](src/api/errors.test.ts), [errorMessage.test.ts](src/i18n/errorMessage.test.ts)): zamiana ProblemDetails na `ApiError`, odpowiedź, która nie jest JSON-em, brak sieci, nagłówek `X-Client-Id` i to, czy oba języki mają te same klucze tłumaczeń.
4. Przełączenie języka całego interfejsu i zapamiętanie wyboru.

CI ([ci.yml](.github/workflows/ci.yml)) przy każdym PR i pushu na `main` uruchamia lint, typecheck, testy i build. Wdrożenie też zaczyna od testów.

## Dodatki

- Tryb jasny i ciemny. Domyślnie według ustawień systemu; wybór jest zapamiętywany i stosowany przed pierwszym renderem, więc strona nie miga na biało.
- Polski i angielski: cały interfejs, komunikaty błędów, formaty dat i liczb oraz odmiana liczebników.
- Układ dopasowany do telefonu. Kalendarz pokazuje tam jeden dzień, a zakres zaznacza się przytrzymaniem.
- Wykres udziału czystej energii co 30 minut z linią "teraz" i podświetlonym najlepszym oknem ładowania.
- Okno ładowania dla wybranej ładowarki, które pomija zajęte terminy i jednym przyciskiem wypełnia formularz rezerwacji.
- W kalendarzu ładowarki własne rezerwacje mają inny kolor, a zaznaczenie wolnego zakresu wypełnia formularz.
- Średni udział czystej energii dla wybranego terminu widać już w formularzu, a przy każdej rezerwacji jest "zielony wynik".
- Podpowiedź najbliższego wolnego terminu przy konflikcie.
- Historia minionych i anulowanych rezerwacji zapamiętana w przeglądarce.
- Eksport rezerwacji do kalendarza (`.ics`) i CSV.
- Ostrzeżenie, gdy serwis prognoz nie działa i backend zwraca dane z cache.
- Link "przejdź do treści", etykiety ARIA i legenda kalendarza.
