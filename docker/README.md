# docker: testmiljön (Spree, Postgres, Mailpit och butiken)

Bygger en komplett Spree-butik i Docker från noll, med ett kommando, och kontrollerar att den blev rätt.

## Första gången

1. Kopiera `docker/.env.example` till `docker/.env` och fyll i `SECRET_KEY_BASE` och `ADMIN_PASSWORD` (se kommentarerna i filen).
2. Kör från repots rot:

   ```bash
   npm run env:setup
   ```

## Vad du får

| Vad                | Var                                                         |
| ------------------ | ----------------------------------------------------------- |
| Spree (API, admin) | http://localhost:4000 (admin: `/dashboard`)                 |
| Mejlfångare        | http://localhost:8026                                       |
| Admin-konto        | `ADMIN_EMAIL` och `ADMIN_PASSWORD` från `.env`              |
| Data               | Demoprodukter i USD, marknad USA, betalsättet Check synligt |

## Vardag

| Vill du...              | Kör (i den här mappen)        |
| ----------------------- | ----------------------------- |
| Se status               | `docker compose ps`           |
| Stoppa men behålla data | `docker compose stop`         |
| Starta igen             | `docker compose up -d --wait` |
| Börja om från noll      | `node setup.mjs`              |
| Läsa loggen från Spree  | `docker compose logs web`     |

## Varför så här (lärdomar från spiken)

Bygg alltid från noll i ett svep, starta med `--wait`, välj land och valuta i uppsättningen, välj data efter namn, och stäng aldrig av ett skydd för att komma förbi ett fel.
Versionerna är låsta (Spree 6.0.6, Mailpit v1.29) så att samma kod körs varje gång.
