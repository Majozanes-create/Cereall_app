# Cereall 🥣

Chrupiące odkrywanie filmów: szukaj, losuj, oceniaj i układaj filmy w pudełka vibe'ów.

> **Stan: etap 2.** Działa: ekran startowy (pokój z projektorem), ekran główny z ramą na ulubiony film, pudełkiem do losowania i regałem z kasetami, wyszukiwarka filmów z TMDB, karta filmu (rok, reżyser, gatunki, oceny TMDB i opcjonalnie IMDb, platformy w Polsce, moja ocena, opinie), losowanie (ocena, gatunek, lata, źródło), pudełka vibe'ów z przytrzymaniem plakatu, obejrzane i do obejrzenia.

Bez klucza TMDB (albo gdy serwer jest niedostępny) aplikacja przechodzi w **tryb danych przykładowych**: kilkanaście filmów wpisanych na sztywno, z plakietką „dane przykładowe” w rogu.

## Uruchomienie u siebie

Potrzebujesz [Node.js](https://nodejs.org) w wersji 20 lub nowszej.

```bash
npm install
npm run dev
```

Aplikacja ruszy pod adresem http://localhost:3000.

Żeby lokalnie działała prawdziwa baza filmów, skopiuj `.env.example` jako `.env` i wpisz w nim `TMDB_API_KEY=...`. Serwer deweloperski sam obsłuży `/api/tmdb` tak samo jak Vercel. Plik `.env` nie trafia do repozytorium.

## Wrzucenie na GitHuba

1. Załóż nowe, puste repozytorium na github.com (np. `cereall`).
2. W folderze projektu:

```bash
git init
git add .
git commit -m "Cereall – etap 1"
git branch -M main
git remote add origin https://github.com/TWOJ-LOGIN/cereall.git
git push -u origin main
```

Plik `.env` jest w `.gitignore`, więc klucze nie trafią do repozytorium.

## Wdrożenie na Vercel

1. Zaloguj się na vercel.com kontem GitHub.
2. **Add New… → Project**, wybierz repozytorium `cereall`, kliknij **Import**.
3. Vercel sam rozpozna Vite: zostaw domyślne ustawienia i kliknij **Deploy**.
4. Każdy kolejny `git push` wdraża nową wersję automatycznie.

### Klucz TMDB

1. W projekcie na Vercelu: **Settings → Environment Variables**.
2. Dodaj zmienną `TMDB_API_KEY` z wartością swojego klucza (API Key v3) dla środowisk Production, Preview i Development.
3. Opcjonalnie dodaj `OMDB_API_KEY` dla prawdziwych ocen IMDb.
4. **Deployments → … → Redeploy**, żeby zmienne zaczęły działać.


## Kroje pisma

Bitter (nagłówki), Archivo Black (logo) i DM Sans (tekst) są dołączone w `public/fonts` (licencja OFL), przycięte do łaciny z pełnymi polskimi znakami. Nie zależą od Google Fonts, więc działają tak samo na iPhonie i offline.

## Logo TMDB

Warunki TMDB wymagają ich logo w aplikacji. Pobierz oficjalne logo ze strony TMDB (sekcja „Logos & Attribution”), zapisz je jako `public/tmdb-logo.svg`, a pojawi się w ustawieniach w „O aplikacji”.

## iPhone

Otwórz stronę w Safari → **Udostępnij → Do ekranu początkowego**. Cereall uruchomi się na pełnym ekranie, jak zwykła aplikacja.

## Jak to jest zbudowane

- `api/tmdb.ts`, `api/omdb.ts` – funkcje Vercela, pośrednik do TMDB/OMDb. Klucz zostaje na serwerze, przepuszczane są tylko potrzebne zapytania, odpowiedzi są cache'owane.
- `src/api/movies.ts` – wyszukiwanie, szczegóły, losowanie, tryb danych przykładowych.
- `src/state/library.ts` – Twoja kolekcja (obejrzane, do obejrzenia, oceny, opinie, vibe'y, honorowe miejsce), zapisywana w przeglądarce. Kopię zrobisz w ustawieniach.
- `src/lib/rarity.ts` – progi kolorów rzadkości (Hit, Znany, Nisza, Złota perełka).
- `src/data/vibes.ts` – 8 pudełek vibe'ów.
