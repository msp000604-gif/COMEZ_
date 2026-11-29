# COMEZ · Maaltijdpas

Afzonderlijk GitHub Pages-prototype: studentregistratie via persoonlijke NFC-URL, wachtwoordlogin, fictieve €30-betaling voor zes maaltijden gedurende één maand, onderzoekersuitgifte en enquêtes per afhaling.

**Begin met [START_HIER.md](START_HIER.md). Gebruik een nieuwe repository én een nieuw Supabase-project.** De bestaande COMEZ-site wordt niet gewijzigd.

- `index.html`, `student.js`: studentenkant.
- `admin.html`, `admin.js`: onderzoeksdashboard, vragen, groepen en CSV.
- `merchant.html`, `merchant.js`: tags en gesimuleerde uitgifte.
- `backend/setup.sql`: nieuwe database, toegangscontrole en transacties.
- `supabase/functions/send-meal-push`: optionele pushfunctie.
- `config.js`: eigen nieuwe project-URL en publishable key invullen.
- `manifest.webmanifest`, `sw.js`: beginschermweergave en pushafhandeling.

Geen echte betaling of koppeling met kassasystemen. De tag is een URL-drager, geen loginbewijs. Alleen geautoriseerde onderzoekers kunnen maaltijden afschrijven. Installatie en echte toesteltests zijn nog nodig.

## Lokale controles

Node.js 20+:

```sh
npm ci
npm test
npm run dev
```

Tests gebruiken een lokale PostgreSQL-engine (PGlite), dus geen productiedatabase. GitHub Pages serveert de bestanden direct; geen build nodig. `node_modules` hoeft niet naar GitHub.

## Verificatie — 29 november 2026

JavaScript-syntax gecontroleerd. Drie geautomatiseerde tests geslaagd, waaronder een uitgebreide databaseflow met autorisatie, tagkoppeling, aankoopherhaling, afschrijving, dubbele bevestiging, verlopen/lege passen, vragenlijstvalidatie, export en verwijdering. Statische pagina's visueel gecontroleerd. Geen live Supabase-authenticatie, fysieke NFC, iPhone-push of gelijktijdige netwerkbelasting getest.
