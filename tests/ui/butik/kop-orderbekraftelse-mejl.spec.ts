import { test, expect } from '@playwright/test';
import { köpSomGäst, unikEpost } from './kassa';

// UI och API i samma test: köpet görs i webbläsaren, mejlet kontrolleras via Mailpits API.
// Mailpit fångar ALL e-post från Spree (se docker-compose.yml), så inget skickas till riktiga brevlådor.
// Mailpits API (utforskat 2026-12-06): GET /api/v1/search?query=to:<adress> listar mejlen till en adress,
// GET /api/v1/message/<ID> ger ett mejl med ämne och text.
const MAILPIT = 'http://localhost:8026/api/v1';

test('BUT-07 orderbekräftelsen kommer som mejl med rätt ordernummer', async ({ page, request }) => {
  const epost = unikEpost(); // unik, så att vi hittar just DET HÄR köpets mejl

  const ordernummer = await test.step('Köp en vattenkokare som gäst', () => köpSomGäst(page, epost));

  // Mejlet skickas i bakgrunden, en kort stund efter köpet. expect.poll frågar om och om igen tills
  // svaret stämmer (eller tiden tar slut). Det är väntan på ett bevis, inte en fast väntetid.
  const mejlId = await test.step('Vänta på mejlet i Mailpit', async () => {
    let id = '';
    await expect
      .poll(
        async () => {
          const svar = await request.get(`${MAILPIT}/search`, { params: { query: `to:"${epost}"` } });
          const { messages } = await svar.json();
          id = messages[0]?.ID ?? '';
          return messages.length;
        },
        { message: `inget mejl kom till ${epost}`, timeout: 15_000 },
      )
      .toBe(1); // exakt ett: ett köp ska ge ett mejl, inte två
    return id;
  });

  await test.step('Kontrollera mejlets innehåll', async () => {
    const mejl = await (await request.get(`${MAILPIT}/message/${mejlId}`)).json();
    expect(mejl.Subject).toBe(`Shop Order Confirmation #${ordernummer}`); // samma nummer som på bekräftelsesidan
    expect(mejl.Text).toContain(`Order ${ordernummer} Summary`);
    expect(mejl.Text).toContain('Order Total: $49.99'); // 44,99 för vattenkokaren + 5,00 i frakt
  });
});
