# Demand forecast: Croatian tourist nights and summer drinks (2017–2027)

Interactive dashboard of monthly tourist nights in Croatia (Eurostat, Jan 2017 – Aug 2026) with coast temperature,
seasonal index, a backtested 2025 forecast, the 2027 forecast and a level vs chase production plan for a summer drink.
Static site (HTML/CSS/JS + Chart.js), no build step.

- `data.js`: monthly nights (Eurostat tour_occ_nim), temperature (NASA POWER), forecast, backtest and plan rows from the Excel workbook
- `app.js`: renders the explorer, findings and production plan
- Deploy: import the repo in Vercel (Framework preset: **Other**, no build command).
