# Testkatalog

Kartan över vad som **borde** testas, och vad som faktiskt är testat. Testerna skrivs utifrån katalogen, inte tvärtom.

**Risk** = hur troligt felet är × hur illa det blir för kunden eller butiken. **H** testas först och djupast, **L** kan vänta.

**Status:** ✅ automatiserad · 📋 planerad · ⛔ medvetet bortvald (skälet står i raden)

**Tekniker** (varför just det här fallet valts):

- **Ekvivalensklass:** en representant per grupp av indata som beter sig likadant (en giltig e-post räcker, vi testar inte hundra).
- **Gränsvärde:** fel bor i kanterna, till exempel antal 0, 1 och mer än lagret.
- **Negativt fall:** att systemet säger nej när det ska.
- **Åtkomst:** att rätt person, och bara rätt person, når något.
- **Flöde:** en hel användarresa från start till mål.

## Hälsa och produkter (API)

| ID     | Fall                                          | Risk | Teknik          | Status |
| ------ | --------------------------------------------- | ---- | --------------- | ------ |
| API-01 | Spree svarar på hälsokontrollen               | H    | Röktest         | ✅     |
| API-02 | Produktlistan svarar, alla priser i USD       | M    | Ekvivalensklass | ✅     |
| API-03 | En känd produkt har rätt namn, pris och lager | M    | Ekvivalensklass | ✅     |
| API-04 | En produkt som inte finns ger 404             | L    | Negativt        | ✅     |
| API-05 | Utan API-nyckel nekas (401)                   | H    | Åtkomst         | ✅     |
| API-06 | En påhittad API-nyckel nekas (401)            | H    | Åtkomst         | ✅     |

## Kundvagn (API)

| ID     | Fall                                                   | Risk | Teknik     | Status |
| ------ | ------------------------------------------------------ | ---- | ---------- | ------ |
| API-07 | En ny kundvagn är tom och i USD                        | M    | Flöde      | ✅     |
| API-08 | Två varor ger rätt total                               | H    | Flöde      | ✅     |
| API-09 | Kundvagnen kan inte läsas utan sin token (403)         | H    | Åtkomst    | ✅     |
| API-10 | En annan kunds token kan varken läsa eller ändra       | H    | Åtkomst    | ✅     |
| API-11 | Antal 0 eller negativt nekas                           | H    | Gränsvärde | 📋     |
| API-12 | Fler än som finns i lager nekas                        | M    | Gränsvärde | 📋     |
| API-13 | Ändra antal och ta bort en rad räknar om totalen       | M    | Flöde      | 📋     |
| API-14 | Admin-API:t lämnar inte ut data utan inloggning (401)  | H    | Åtkomst    | 📋     |
| API-15 | E-post utan toppdomän nekas vid registrering (bugg #3) | M    | Negativt   | ✅     |

## Sök (butiken)

| ID     | Fall                                           | Risk | Teknik          | Status |
| ------ | ---------------------------------------------- | ---- | --------------- | ------ |
| BUT-01 | Sök, lägg i kundvagnen, rätt pris i kundvagnen | H    | Flöde           | ✅     |
| BUT-06 | Sökning utan träff visar ett tydligt tomt läge | L    | Ekvivalensklass | 📋     |

## Kassa (butiken)

| ID     | Fall                                                   | Risk | Teknik          | Status                                    |
| ------ | ------------------------------------------------------ | ---- | --------------- | ----------------------------------------- |
| BUT-02 | Gästköp hela vägen till orderbekräftelse               | H    | Flöde           | ✅                                        |
| BUT-07 | Orderbekräftelsen kommer som mejl med rätt ordernummer | H    | Flöde           | ✅                                        |
| BUT-08 | Ett tomt obligatoriskt adressfält stoppar kassan       | H    | Negativt        | ✅                                        |
| BUT-09 | En ogiltig e-postadress stoppar kassan                 | M    | Ekvivalensklass | 📋                                        |
| BUT-10 | Inloggad kund köper, ordern syns under kontot          | M    | Flöde           | 📋                                        |
| –      | Betalning via extern leverantör (kort)                 | H    | –               | ⛔ Kräver ett externt konto, Check räcker |

## Konto (butiken)

| ID     | Fall                                           | Risk | Teknik   | Status |
| ------ | ---------------------------------------------- | ---- | -------- | ------ |
| BUT-03 | En ny kund kan registrera ett konto            | H    | Flöde    | ✅     |
| BUT-04 | Registrering nekas när lösenorden inte stämmer | M    | Negativt | ✅     |
| BUT-05 | En registrerad kund kan logga in               | H    | Flöde    | ✅     |
| BUT-11 | Fel lösenord vid kundinloggning nekas          | M    | Negativt | ✅     |
| BUT-12 | En e-post som redan finns kan inte registreras | M    | Negativt | 📋     |
| BUT-13 | En utloggad besökare når inte orderhistoriken  | H    | Åtkomst  | ✅     |
| BUT-14 | En e-post utan toppdomän nekas (känd bugg #3)  | M    | Negativt | ✅     |

## Admin

| ID    | Fall                                               | Risk | Teknik   | Status |
| ----- | -------------------------------------------------- | ---- | -------- | ------ |
| UI-01 | Admin kan logga in                                 | H    | Flöde    | ✅     |
| UI-02 | Fel lösenord nekas                                 | H    | Negativt | ✅     |
| UI-03 | Övning: de fyra kontrolltyperna vid fel inloggning | L    | Övning   | ✅     |
| UI-04 | En utloggad besökare når inte adminsidorna         | H    | Åtkomst  | ✅     |
| UI-05 | En kund (inte admin) når inte adminsidorna         | H    | Åtkomst  | 📋     |

## Icke-funktionellt

| ID      | Fall                                                | Risk | Teknik         | Status                        |
| ------- | --------------------------------------------------- | ---- | -------------- | ----------------------------- |
| A11Y-01 | Kassan har inga allvarliga tillgänglighetsfel (axe) | M    | Tillgänglighet | 📋                            |
| PERF-01 | Store API klarar en baslinje med k6                 | M    | Prestanda      | 📋                            |
| VIS-01  | Produktsidan ser likadan ut som baslinjen           | L    | Visuellt       | 📋                            |
| –       | Firefox och WebKit                                  | L    | –              | ⛔ Senare, Chromium räcker nu |
