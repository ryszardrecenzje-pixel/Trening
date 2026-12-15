# 🏋️ Trening w domu

## Wersja 2.0 – aplikacja na telefon (folder `docs/`)

Nowa wersja działa w przeglądarce i instaluje się na telefonie jak zwykła aplikacja (PWA).
**Dane zapisują się w pamięci telefonu** – nie znikają po zamknięciu ani po ponownym uruchomieniu.

- Mapa ciała (przód i tył) – dotykasz mięśni, które chcesz trenować; gotowe zestawy: Góra, Dół, Push, Pull, Brzuch, Ramiona, Sugerowane
- „Sugerowane” wybiera partie, które najdłużej odpoczywały; mapa pokazuje mięśnie trenowane w ostatnich 48 h
- Cel (mięśnie / siła / spalanie / kondycja), czas 10–60 min, poziom, sprzęt, rozgrzewka
- Podgląd planu: zamiana, usuwanie i dodawanie ćwiczeń, zapisywanie ulubionych treningów
- Odtwarzacz: odliczanie 3-2-1, stoper, automatyczne przerwy, dźwięki, lektor po polsku, wibracje, ekran nie gaśnie
- Zapis powtórzeń i ciężaru, rekordy, RPE, notatki
- Postępy: cel tygodniowy, seria dni, minuty z 8 tygodni, serie na partie mięśni, kalendarz, historia
- Plan tygodnia (dni treningowe → automatyczny podział Góra/Dół/Push/Pull) i przypomnienia jako plik kalendarza (.ics)
- Automatyczna progresja: +powtórzenia / +sekundy / +kg, gdy ostatnio poszło łatwo
- Tryby: serie, obwód 40/20, Tabata 20/10; rozciąganie na koniec dobrane do trenowanych partii
- Wykres postępu każdego ćwiczenia, pomiary ciała (waga, obwody) z wykresem
- Działa offline; kopia zapasowa do pliku (wczyta też kopię ze starej wersji Streamlit)

### Uruchomienie

GitHub → **Settings → Pages** → Source: *Deploy from a branch* → Branch: `main`, folder `/docs` → Save.
Po minucie aplikacja będzie pod adresem `https://<użytkownik>.github.io/trening/`.
Na telefonie: otwórz adres → iPhone: Udostępnij → „Do ekranu początkowego”; Android: ⋮ → „Zainstaluj aplikację”.

Lokalnie: `python -m http.server -d docs 8000` i wejdź na http://localhost:8000

### Pliki

```
docs/index.html          strona aplikacji
docs/app.js              cała logika (generator, odtwarzacz, statystyki, zapis)
docs/styles.css          wygląd
docs/exercises.js        baza 186 ćwiczeń (w tym 18 rozciągających) z przypisanymi mięśniami
docs/sw.js               tryb offline
docs/manifest.webmanifest, docs/icons/   instalacja na telefonie
```

---

## Wersja 1 – Streamlit (bez zmian)


Streamlit + opcjonalnie **Supabase** (historia, ulubione, ustawienia).

## Funkcje

- Plany dopasowane do sprzętu, GIF-y, stoper (Start/Stop + 3 s)
- Rozgrzewka, ulubione, RPE, streak, PL/EN
- **Supabase** albo lokalny JSON (fallback)
- Eksport/import backupu

## Szybki start (lokalnie)

```bash
pip install -r requirements.txt
streamlit run app.py
```

Bez secrets działa w trybie **local JSON**.

## Podłączenie Supabase

### 1. Projekt i tabele

1. [supabase.com](https://supabase.com) → New project  
2. **SQL Editor** → wklej `supabase/schema.sql` → **Run**

### 2. Klucze API

**Project Settings → API**:
- Project URL  
- `anon` `public` key  

### 3a. Streamlit Cloud

**Settings → Secrets**:

```toml
[supabase]
url = "https://YOUR_PROJECT.supabase.co"
anon_key = "eyJ..."
```

Reboot app.

### 3b. Lokalnie

```bash
cp .streamlit/secrets.toml.example .streamlit/secrets.toml
# uzupełnij url i anon_key
```

W aplikacji: **Więcej → Baza danych** pokaże status połączenia.

## Auth (później)

Tabele mają kolumnę `user_id` (nullable).  
Obecnie dane są wiązane z `client_id` (UUID urządzenia).  
Po dodaniu logowania: zapis `auth.uid()` + zaostrzenie RLS.

## Struktura

```
app.py
data/exercises.py
utils/
  storage.py          # Supabase + JSON fallback
  supabase_client.py
  workout.py audio.py i18n.py
supabase/schema.sql
.streamlit/secrets.toml.example
```

## requirements

```
streamlit==1.39.0
supabase==2.10.0
```
