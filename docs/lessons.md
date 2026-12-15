# Lärdomar

Regler som kommer från riktiga misstag i det här projektet.

## Tester

- **Mät innan du höjer en väntetid.** Köp föll på tid när varje test kördes fem gånger. Orsaken var inte långsamma köp utan
  Sprees anropsgräns per nyckel (429) och för många samtidiga tester mot en server med 3 trådar. Rättat med
  `SPREE_RATE_LIMIT_PER_KEY` och färre workers. De höjda väntetiderna togs bort igen.
- **CI-maskinen är mindre än din dator.** Nattkörningen 2026-12-07: 2 röda och 3 flaky av 115. Spåret visade en snabb server
  (under 1,1 s) men en webbläsare som väntade 10 s på CPU. Med 2 workers i stället för 4: 115 av 115, och 233 s i stället för 332 s.
- **En kontroll kan vara grön av fel skäl.** I BUT-08 syntes texten "Enter your shipping address" även med en komplett adress.
  Det upptäcktes först när testet bröts med flit. Nu kontrolleras felet som visas efter Place Order.
- **Vänta på bevis**, till exempel en adress eller ett synligt fraktsätt, aldrig en fast tid.
- **Unik testdata** när ett test skapar något, och mönster för det som växlar, till exempel ordernummer.
- Butiken sparar adressen först när fokus **lämnar adressrutan**.
- I aria-snapshoter skrivs `#` som `\#`, eftersom de är YAML.

## Miljö och CI

- Testa butiken i **produktionsläge**. Med `npm run dev` gör klick före hydrering ingenting.
- **En ren maskin hittar det en lokal döljer.** Första CI-körningen föll på ett värde som låg kvar i en gammal lokal `.env`.
- Butikens publika nyckel blir ny varje gång miljön byggs. `setup.mjs` sparar den i `docker/.env`.
- **Kontrollera slutkoden, inte bara sista raden.** Ett lint-fel doldes lokalt av `npm run check | tail -1` och stoppade CI.
- GitHub kan starta schemalagda körningar flera timmar sent. Det är normalt.
