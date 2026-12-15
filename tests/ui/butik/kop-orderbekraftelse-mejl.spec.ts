import { test, expect } from '@playwright/test';
import { unikEpost } from '../../support/testdata';
import { köpSomGäst } from './kassa';

// Köpet görs i webbläsaren, mejlet kontrolleras via Mailpits API. Mailpit fångar all e-post från Spree,
// så inget skickas till riktiga brevlådor.
const MAILPIT = 'http://localhost:8026/api/v1';

test('BUT-07 orderbekräftelsen kommer som mejl med rätt ordernummer', async ({ page, request }) => {
  const epost = unikEpost();

  const ordernummer = await test.step('Köp en vattenkokare som gäst', () => köpSomGäst(page, epost));

  // Mejlet skickas i bakgrunden en kort stund efter köpet. expect.poll frågar tills svaret stämmer.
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
        { message: `antal mejl till ${epost}`, timeout: 15_000 },
      )
      .toBe(1); // exakt ett: ett köp ska ge ett mejl, inte två
    return id;
  });

  await test.step('Kontrollera mejlets innehåll', async () => {
    const mejl = await (await request.get(`${MAILPIT}/message/${mejlId}`)).json();
    expect(mejl.Subject, 'mejlets ämne').toBe(`Shop Order Confirmation #${ordernummer}`);
    expect(mejl.Text, 'ordernumret i mejlet').toContain(`Order ${ordernummer} Summary`);
    expect(mejl.Text, 'totalen i mejlet: 44,99 + 5,00 i frakt').toContain('Order Total: $49.99');
  });
});
