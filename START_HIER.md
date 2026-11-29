# COMEZ maaltijdpas — stap voor stap

Dit is een NIEUWE website met een NIEUWE database. Je huidige COMEZ-onderzoek blijft bestaan. Dit pakket is nog niet online geïnstalleerd. Betalen en maaltijden ophalen zijn simulaties; er wordt nooit geld geïnd.

## 1. Nieuwe GitHub-repository

Maak een nieuwe openbare repository, bijvoorbeeld `COMEZ-maaltijdpas`. Pak de ZIP uit en upload de INHOUD van de map: `index.html`, `config.js`, de andere bestanden en de submappen moeten direct in de repository staan. Upload niet de ZIP zelf. Gebruik je bestaande COMEZ-repository niet.

Ga naar Settings → Pages. Kies Deploy from a branch, branch `main`, map `/(root)` en Save. Wacht tot de deployment groen is. Gebruik daarna de link die GitHub bij Pages toont. Bewaar die link; hieronder noemen we die SITE-URL.

## 2. Nieuwe Supabase-database

Maak een nieuw Supabase-project, bijvoorbeeld `comez-maaltijdpas`. Bewaar het databasewachtwoord zelf. Open SQL Editor → New query. Plak de volledige inhoud van `backend/setup.sql` en voer die eenmaal uit. Gebruik deze query uitsluitend in het nieuwe project, niet in de bestaande studie.

De query maakt deelnemers, tags, maaltijdpassen, afhalingen, antwoorden en onderzoekersrechten aan. Er staan twaalf voorbeeldvragen in, twee per dimensie. Controleer hun inhoud en de richting van de adjectieven vóór je onderzoek start.

## 3. Website verbinden

Zoek in het nieuwe Supabase-project de Project URL en publishable key. Bewerk `config.js` in de nieuwe GitHub-repository:

```js
window.COMEZ_CONFIG = {
  supabaseUrl: 'JOUW-NIEUWE-PROJECT-URL',
  supabasePublishableKey: 'JOUW-NIEUWE-PUBLISHABLE-KEY',
  studyContact: 'COMEZ-onderzoeksteam',
  vapidPublicKey: '',
};
```

Commit de wijziging en wacht op de nieuwe deployment. Alleen de publishable key hoort hier. Plaats nooit een databasewachtwoord, secret key of service_role key in GitHub.

Bij Supabase Authentication → URL Configuration: zet Site URL op de exacte SITE-URL inclusief repositorypad en afsluitende slash. Voeg diezelfde URL en de URL met `index.html` toe aan Redirect URLs. Dit zijn de bestemmingen voor bevestigings- en herstelmails. Laat e-mailbevestiging ingeschakeld. Voor meerdere proefpersonen kan eigen SMTP nodig zijn door de limieten van de standaard maildienst.

## 4. Onderzoeker toevoegen

Maak via Supabase Authentication → Users → Add user een account aan voor je onderzoeker, met e-mailadres en wachtwoord. Bevestig dat account via de mail of de beheeroptie. Voer daarna deze aparte SQL-query uit met het juiste e-mailadres:

```sql
insert into pass_private.admins (user_id)
select id from auth.users where lower(email) = lower('onderzoeker@voorbeeld.be')
on conflict do nothing;

select u.email from pass_private.admins a
join auth.users u on u.id = a.user_id;
```

Controleer of jouw e-mailadres in het resultaat staat. Geen resultaat betekent dat het account nog niet bestaat of het adres niet overeenkomt. Herhaal dit voor elke extra onderzoeker. Alleen een account in Authentication maken geeft nog geen onderzoekersrechten.

Open de website en kies Onderzoek. De bestaande dashboardfuncties zijn meegenomen: deelnemers, groepen A/B/C/D (3/4/6/12 sliders), vragen beheren en antwoorden exporteren. Nieuwe deelnemers registreren zichzelf met een wachtwoord; de oude toegangscodes worden niet overgezet. Ook bestaande deelnemers en antwoorden worden niet gekopieerd.

## 5. NFC-tags voorbereiden

Open vanuit het dashboard de uitgiftepagina (`merchant.html`). Maak daar een nieuwe tag aan en kopieer de gegenereerde taglink. Schrijf deze volledige link als een URL-record op één NFC-tag met je NFC-schrijfapp. Iedere fysieke tag krijgt een andere gegenereerde link.

De link bevat een willekeurige tagcode, geen studentennummer, wachtwoord of maaltijdensaldo. Het saldo staat in de database. Een tag is na registratie gekoppeld aan één student. Deel ongebonden tags alleen uit aan de juiste deelnemer: degene die een ongekoppelde taglink als eerste registreert, claimt de tag. Dit prototype verifieert geen studentenkaart.

## 6. Student registreren en demo betalen

Scan de tag met de telefoon en tik op de NFC-linkmelding. Vul naam, studentennummer (`s` + zeven cijfers), campus, e-mail en een wachtwoord van minstens tien tekens in. Bevestig indien gevraagd de e-mail en log daarna in. Open zo nodig de tag opnieuw na de bevestiging.

Kies Maaltijdpas kiezen → de demo-betaalknop. Er worden geen kaartgegevens gevraagd en geen kosten aangerekend. De pas geeft zes maaltijden, geldig tot één maand na activering. Geen automatische verlenging; niet-gebruikte maaltijden vervallen. Een nieuwe pas kan worden gekozen wanneer de vorige leeg of verlopen is.

De student moet bij opnieuw openen of herladen opnieuw inloggen. De NFC-link is geen automatische login. Een reeds geopende sessie blijft kort bruikbaar; na meer dan vijf minuten op de achtergrond wordt opnieuw inloggen gevraagd.

## 7. Maaltijd ophalen simuleren

Log op de onderzoekerstelefoon in op de uitgiftepagina en schakel de uitgiftemodus in. Kies Albert Heijn of Komida als gesimuleerde locatie.

Op een geschikte Android-browser kan de knop NFC scannen rechtstreeks lezen. Op iPhone leest de telefoon de URL-tag via het besturingssysteem: houd de tag bij de telefoon, tik op de melding en laat de link openen. De website leest op iPhone niet zelf de NFC-chip uit.

Belangrijk: open de tag in dezelfde browser waarin de onderzoeker ingelogd is en uitgiftemodus aanstaat. Een beginscherm-app en Safari/Chrome kunnen verschillende sessies hebben. Als de studentenpagina opent, log in de browser van de NFC-link opnieuw in als onderzoeker en activeer daar de uitgiftemodus. Als alternatief kun je in de uitgiftepagina de taglink plakken.

Na de scan controleert de onderzoeker de student en bevestigt één maaltijd. Pas dan wordt er één maaltijd afgetrokken en één vragenlijst klaargezet. Een simpele scan door de student kan nooit zelf maaltijden aftrekken. Een herhaalde netwerkpoging trekt niet opnieuw af; bovendien blokkeert de server een tweede afhaling binnen dertig seconden.

De student ziet de vragenlijst en het bijgewerkte saldo in het profiel. Gebruik Vernieuwen als het profiel al openstond. Sliders lopen van 0 tot 100; de middenwaarde wordt pas een antwoord na een bewuste keuze. Volgende vragen slaat een concept op; Antwoorden versturen rondt de afhaling af.

## 8. Meldingen op de telefoon (extra installatie)

Zonder deze stap werken registratie, demo-betalen, afhalen en enquêtes al. De vragenlijst staat dan in het profiel, maar er verschijnt geen systeem-pushmelding op de studententelefoon.

Voor echte pushmeldingen zijn de meegestuurde Supabase Edge Function en VAPID-sleutels nodig. Installeer Node.js en de Supabase CLI volgens hun officiële handleidingen. Open een terminal in de uitgepakte projectmap. Maak een sleutelpaar:

```sh
npx web-push@3.6.7 generate-vapid-keys
```

Bewaar de private key buiten GitHub. Zet alleen de public key bij `vapidPublicKey` in `config.js`. Stel in het NIEUWE Supabase-project bij Edge Functions → Secrets in:

- `VAPID_PUBLIC_KEY`: de public key;
- `VAPID_PRIVATE_KEY`: de private key;
- `VAPID_SUBJECT`: bijvoorbeeld `mailto:onderzoeker@voorbeeld.be`;
- `APP_ORIGIN`: alleen de origin van GitHub Pages, bijvoorbeeld `https://jouwnaam.github.io` (geen repositorypad, geen slash achteraan).

Deploy vervolgens uit deze map naar het NIEUWE project:

```sh
supabase login
supabase functions deploy send-meal-push --project-ref JOUW_NIEUWE_PROJECT_REF
```

De project-ref vind je in Supabase. Controleer extra goed dat dit niet de bestaande studie is. De functie controleert zelf het ingelogde account en onderzoekersrechten. De standaard Supabase-servervariabelen worden door Supabase geleverd.

Op iPhone: voeg de studentensite toe aan het beginscherm, open die app, log in en kies Meldingen inschakelen. Hiervoor is iOS 16.4 of hoger en toestemming nodig. Test op het echte toestel; NFC kan een andere browser openen dan de beginscherm-app. Tikken op een melding opent de vragenlijst na inloggen. Aflevering is afhankelijk van toestemming, browser en verbinding en kan niet gegarandeerd onmiddellijk gebeuren.

Bij de afhaalbevestiging ziet de onderzoeker de pushstatus en kan een mislukte melding opnieuw proberen zonder opnieuw een maaltijd af te trekken. Een survey gaat niet verloren als een melding mislukt. Er is geen automatische achtergrond-herhaalservice geïnstalleerd.

Bronnen: https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/ en https://supabase.com/docs/guides/functions/deploy

## 9. Onderzoek beheren en exporteren

Gebruik A/B/C/D om 3/4/6/12 vragen per afhaling toe te wijzen. Houd minstens twaalf vragen actief. De rotatie volgt afhalingen, niet kalenderdagen. Voor groep C dekken de zes standaardvragen elk één dimensie; bij eigen volgorde of aantallen moet je die dekking zelf controleren.

Bij iedere afhaling worden groep en vragen vastgelegd. Latere wijzigingen gelden voor nieuwe afhalingen; reeds klaargezette enquêtes veranderen niet. De CSV bevat één rij per antwoord, met student, afhaling, locatie, dimensie, vraag, score en tijdstippen. Open die in Excel. De dataset maakt geen automatische wetenschappelijk gevalideerde archetypetoewijzing.

Deelnemer verwijderen wist de bijbehorende onderzoeksdata en blokkeert/ontkoppelt diens tag. Het Authentication-account wordt daarmee niet verwijderd; beheer dat apart in Supabase. Bewaar eerst een export wanneer je data wilt behouden.

## 10. Test vóór uitdeling

1. Registreer twee verschillende teststudenten met twee tags.
2. Activeer voor beiden de demo-pas en controleer zes maaltijden.
3. Haal als onderzoeker één maaltijd af: saldo moet vijf zijn.
4. Herhaal dezelfde bevestiging: geen extra afschrijving.
5. Controleer dat de student één vragenlijst ziet en dat een andere student die niet kan openen.
6. Vul alle sliders in, ga naar de volgende vragen en verstuur. Controleer CSV-export.
7. Test C en D: zes respectievelijk twaalf sliders bij de volgende afhaling.
8. Test een geblokkeerde tag, een lege pas, opnieuw inloggen en wachtwoordherstel.
9. Test fysieke NFC en push met de echte iPhone én de onderzoekerstelefoon.

De code heeft lokale databasetests doorstaan. De koppeling met jouw nieuwe Supabase-project, e-mailaflevering, fysieke tags en iPhone-push moet nog op jouw toestellen worden getest.
