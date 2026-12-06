# ADR 0001: Testobjekt för portföljen (utkast)

Status: **föreslaget, go för Spree** (spike 2026-11-25 och 2026-11-27). Kopieras till det nya repot som `docs/adr/0001-testobjekt.md`.

## Sammanhang

Portföljen ska visa ett helt automatiserat QA-flöde mot en e-handel som vi själva kör i Docker: API- och UI-tester, en pipeline som bygger miljön från noll, och ett bugg-flöde.
Kraven: öppen licens som tillåter publicering, Docker-uppsättning, ett dokumenterat API, roller och ett köpflöde som går att automatisera.
Kandidater (research 2026-11-25): Spree, Medusa (reserv), Saleor (GraphQL), Sylius (PHP). Toolshop väljs bort: licensen tillåter inte publicering utan tillstånd.

## Beslut

**Spree 6** (servern BSD-3-Clause, butiken `apps/storefront` MIT), kört med Docker Compose (Spree, Postgres 18, Mailpit).

## Bevis från spiken

| Fråga                       | Resultat                                                                                                           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Startar i Docker            | Ja. Från helt tom databas: databas frisk 7,2 s, Spree frisk 27,0 s med `up -d --wait`                             |
| Minne                       | Under 1 GB (Spree cirka 800 MB, Postgres cirka 84 MB, Mailpit cirka 10 MB)                                         |
| Uppsättning i ett svep      | `up -d --wait`, `spree init`, admin via engångslänk, `spree sample-data`. Butikens nyckel blev rätt direkt        |
| Demodata                    | 38 produkter, 162 varianter, priser i USD                                                                          |
| Admin-API                   | 553 anrop, 63 behörigheter (scopes). `spree api endpoints` och `spree api schema` ger specen                       |
| Köpflöde i butiken          | Ja, som gäst: kundvagn, adress, frakt (Standard), betalning (Check), order R1003 lagd, total 94,99 USD           |
| Mejl                        | Orderbekräftelsen fångades i Mailpit (ingen riktig e-post skickas)                                                 |
| Egna tester i Spree         | Butiken har egna Playwright-tester (9 filer) och en egen testmiljö (`e2e-backend`). Används som referens, inte kopia |

## Konsekvenser och regler för testmiljön

1. Miljön byggs **från noll i ett svep**, aldrig lappad: `down -v`, `up -d --wait`, init, seed.
2. **Land, språk och valuta bestäms i uppsättningen** (USA, engelska, USD). Ett byte i efterhand gav priser och frakt i fel valuta.
3. Starta alltid med `--wait`: utan väntan kraschade Spree mot en databas som inte var redo.
4. Välj nycklar och data **efter namn**, aldrig "den senaste" (grossistnyckeln krävde inloggning).
5. Sprees testmiljö stänger av hastighetsgränserna för registrering och inloggning, och kör inte jobbkön. Vår testmiljö gör samma sak.
6. Betalsätt måste ha "Visible in storefront" för att synas i butiken. Check används som enkelt testbetalsätt, Bogus-kortet för kortflöden.
7. Stäng aldrig av ett skydd för att komma förbi ett fel (`db:reset` vägrade radera en databas märkt production).

## Testidéer som spiken gav

- Gyllene flödet: sök, kundvagn, adress, frakt, betalning, bekräftelse, mejl (total = pris + frakt).
- Valideringar: "Shipping address is required", "Select a delivery method".
- Behörighet: grossistkanalen nekar okänd besökare, vanliga butiken släpper in. API-nyckel utan en scope får 403.
- Valuta och marknad: priser i rätt valuta, en produkt utan pris går inte att köpa.
- **Fråga att utreda:** en order betald med Check fick betalstatus `paid` direkt ("charge at checkout"). Avsikt eller bugg? Obevisat.
- **Fråga att utreda:** kassan godtog e-posten `playwright@example.ocm` (stavfel i toppdomänen). Rimligt beteende, men ett bra gränsfall för validering.

## Obevisat

Stabilitet över många körningar, att butikens lokatorer är stabila, hur lång tid hela uppsättningen tar i en tom GitHub-runner, och om bilder och jobbkön stör testerna.
