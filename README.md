# Portföljkollen

Ett fullstack-verktyg för **portfölj- och riskanalys av svenska aktier (Stockholmsbörsen / OMXS30)**. Portföljkollen hjälper privatinvesterare att se bortom enbart kursutveckling och förstå sin faktiska riskprofil genom volatilitet, Beta, Max Drawdown, Sharpe-kvot, korrelationsmatris, utdelningsanalys och ett sammanvägt portföljbetyg anpassat efter planerad sparhorisont.

🔗 **Live Demo:** [https://portfoljkollen-seven.vercel.app](https://portfoljkollen-seven.vercel.app)  
> *Tips: Klicka på **"Testa demoportfölj"** på startsidan för 1-klicksåtkomst till en förifylld, skrivskyddad demoportfölj med 8 svenska storbolag – ingen registrering krävs. (Backenden körs på Renders gratisnivå, så första anropet efter inaktivitet kan ta ~30–50 sekunder att vakna.)*

---

## Skärmdumpar

### Startsida & 1-klicks demoportfölj
![Startsida – Portföljkollen](docs/screenshots/landingpage.png)

### Portföljanalys: Portföljbetyg (0–100) & planerad sparhorisont
![Portföljbetyg och delpoäng](docs/screenshots/score.png)

### Historisk utveckling vs OMXS30 (6 mån – 5 år)
![Utvecklingsgraf mot OMXS30](docs/screenshots/omxcomparison.png)

### Korrelationsmatris (Heatmap)
![Korrelationsmatris mellan innehav](docs/screenshots/correlation.png)

### Portföljöversikt & innehavstabell
![Innehavstabell och KPI-översikt](docs/screenshots/stocks.png)

---

## Funktioner

### Portföljhantering & Import
* **Autentisering & privata portföljer:** Registrering och inloggning med `bcrypt`-hashade lösenord, JWT-tokens (`OAuth2PasswordBearer`) och strikt ägarskapskontroll per användare i PostgreSQL.
* **Skrivskyddat demoläge:** 1-klicksinloggning (`POST /auth/demo`) med API-spärr (`403 Forbidden`) mot ändringar, så besökare fritt kan utforska alla grafer och analyser utan att påverka demoportföljen.
* **Live-översikt:** Realtidskurser via `yfinance`, marknadsvärde, GAV, orealiserad vinst/förlust i kr och %, samt snabb aktiesökning (inkl. A-, B- och C-aktier).
* **CSV-import (Avanza & generiskt format):** Ladda upp exportfiler från Avanza (*"Mitt sammanställda innehav"* / *"per konto"*) eller egna CSV-filer. Parsern hanterar semikolon/komma, svenska decimalkomman, BOM-tecken, sammanslagning av dubbletter med viktat GAV och hoppar snyggt över fonder/utländska valutor. En nedladdningsbar exempelfil (`.csv`) finns direkt i gränssnittet.

### Analysmotor (`Portföljanalys`)
* **Sammanvägt Portföljbetyg (0–100) & sparhorisont:**
  * Beräknas på en fast 3-årig historisk bas (oberoende av grafens tidszoom) och delas upp i 4 transparenta delområden: *Spridning & koncentration (30 p)*, *Risk & stabilitet (25 p)*, *Riskjusterad avkastning (25 p)* och *Samvariation / Korrelation (20 p)*.
  * Omedelbar lokal växling i UI mellan planerad sparhorisont (**1 år**, **3 år**, **5 år**, **10+ år**), där kortsiktig volatilitet väger tyngre på 1 år medan strukturell koncentration och korrelation straffas lika hårt oavsett horisont.
* **Interaktiv utvecklingsgraf vs OMXS30:** Jämför portföljens kumulativa procentutveckling mot `OMXS30` över **6 mån, 1 år, 3 år och 5 år**, med klickbara filter-chips för att tända/släcka enskilda aktier i samma graf.
* **Kvantitativ riskanalys:** Annualiserad volatilitet, Beta mot `OMXS30`, Max Drawdown och Sharpe-kvot.
* **Utdelningsanalys:** Faktiska utdelningar senaste 12 månaderna (`TTM` via `ticker.dividends`), portföljens direktavkastning, beräknad års- och månadsutdelning per aktie samt 5-årig historisk stapelgraf.
* **Korrelationsmatris (Heatmap):** Färgkodad korrelationsmatris mellan samtliga aktier som automatiskt lyfter fram starkt samvarierande par (≥ 0,75).
* **Branschfördelning, Aktievikter & Automatiska insikter:** Svenska branschnamn, **Topp 3 / Topp 5**-koncentration samt regelbaserade varningar och insikter på svenska.

---

## Tech Stack & Arkitektur

| Lager | Teknik |
| :--- | :--- |
| **Frontend** | React 19, Vite, Recharts, Vanilla CSS |
| **Backend** | Python, FastAPI, SQLAlchemy, Pydantic, Uvicorn |
| **Analys & Data** | Pandas, NumPy, `yfinance` |
| **Databas** | PostgreSQL (Docker lokalt, Neon i produktion) |
| **Säkerhet** | `bcrypt`, JWT (`python-jose`), miljövariabel-styrd CORS |
| **Hosting / CI/CD** | Vercel (frontend) + Render (backend) + Neon (PostgreSQL) |

```text
portfoljkollen/
├── backend/
│   ├── main.py                  # FastAPI-endpoints, auth, CORS & auto-seed
│   ├── models.py / schemas.py   # SQLAlchemy-tabeller & Pydantic-scheman
│   ├── database.py / security.py
│   ├── services/
│   │   ├── market_data.py       # 5-års priscache + Pandas-slicing & utdelningscache
│   │   └── csv_import.py        # Svensk/Avanza CSV-parser med viktat GAV
│   └── analysis/
│       ├── portfolio_analysis.py # Aktievikter, branscher & Topp 3/5
│       ├── risk_analysis.py      # Volatilitet, Beta, Drawdown, Sharpe & tidsserier
│       ├── correlation.py        # Korrelationsmatris & högt korrelerade par
│       ├── dividend_analysis.py  # TTM-utdelningar & 5-års historik
│       ├── scoring.py            # Portföljbetyg (0–100) för 4 sparhorisonter
│       └── insights.py           # Regelbaserade insikter på svenska
├── frontend/
│   └── src/
│       ├── LandingPage.jsx      # Startsida med produktförhandsvisning & 1-klicksdemo
│       ├── Login.jsx            # Inloggning & registrering
│       ├── Dashboard.jsx        # KPI-kort, flikväxlare, innehavstabell & demoläge
│       ├── CsvImportCard.jsx    # CSV-uppladdning + nedladdningsbar mall
│       ├── PortfolioAnalysis.jsx
│       ├── PortfolioScoreCard.jsx
│       ├── PerformanceChart.jsx
│       └── DividendAnalysis.jsx
└── docker-compose.yml           # Lokal PostgreSQL 16-databas
```

---

## Tekniska designval & avgränsningar

* **Prestanda via 5-års cache:** `market_data.py` hämtar och cachar 5 års kursdata per aktie en enda gång (12 timmars TTL) och skär ut `6 mån / 1 år / 3 år / 5 år` direkt i Pandas – vilket eliminerar dubbla anrop mot Yahoo Finance när man byter tidsperiod.
* **Historisk simulering:** Eftersom systemet lagrar nuvarande innehav och GAV (inte en fullständig transaktionsbok) visar de historiska graferna och utdelningsstaplarna hur *dagens* innehav och vikter hade utvecklats historiskt.
* **Fokus på Stockholmsbörsen (SEK):** Avgränsningen till svenska aktier i SEK säkerställer att nyckeltal, utdelningar och jämförelser mot `OMXS30` blir matematiskt konsekventa utan dolda valutafällor.

---

## Kör projektet lokalt

### Förutsättningar
* Python 3.11+
* Node.js 18+
* Docker Desktop (för lokal PostgreSQL)

### 1. Miljövariabler
Kopiera `.env.example` till `.env` i projektets rot och fyll i ett lokalt databaslösenord samt en slumpad `SECRET_KEY`:

```bash
cp .env.example .env
```

### 2. Starta PostgreSQL i Docker
```bash
docker compose up -d
```

### 3. Starta Backend (FastAPI)
```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload
```
API:et startar på `http://127.0.0.1:8000` (Swagger-dokumentation på `/docs`). Aktiekatalogen från `stocks.csv` fylls på automatiskt vid första start om databasen är tom.

### 4. Starta Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Öppna `http://localhost:5173` i webbläsaren.

---

## Framtida förbättringar (Roadmap)

* **Google-inloggning (OAuth 2.0 / OpenID Connect)**
* **Transaktionshistorik** för exakta historiska utdelningsdatum (X-dag) och realiserad avkastning
* **Multivaluta (USD/EUR → SEK)** med historisk FX-justering och valbart jämförelseindex (t.ex. S&P 500)
* **Dold exponering** via investmentbolags underliggande innehav (t.ex. Investor → Atlas Copco / ABB)

---

*Ansvarsfriskrivning: Portföljkollen är ett egenutvecklat analysverktyg för utbildning och portföljöverblick och utgör inte finansiell rådgivning.*
