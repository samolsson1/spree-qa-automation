# Tredjepartskod

## storefront/

Mappen `storefront/` är Sprees Next.js-butik (startmallen `nextjs-starter-spree`, skapad med `create-spree-app` 2026-11-25).
Den ingår här för att testmiljön ska kunna byggas från en ren kloning. Den är **inte** mitt arbete och ändras bara där det behövs för testmiljön.

- Licens: MIT, se [storefront/LICENSE](storefront/LICENSE).
- Copyright (c) 2026 Vendo Connect Inc., Vendo Sp. z o.o.
- Borttaget ur kopian: beroenden, byggfiler, miljöfiler och projektets egna Claude-instruktioner (`CLAUDE.md`, `AGENTS.md`, `.claude/`).

## Spree (servern)

Testmiljön kör Sprees officiella Docker-image `ghcr.io/spree/spree:6.0.6`. Spree är öppen källkod; se Sprees eget repo för licensvillkoren.
Detta projekt är inte kopplat till eller godkänt av Spree Commerce.
