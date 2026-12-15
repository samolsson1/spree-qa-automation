// Unik e-post per test: testerna kan köras samtidigt och om och om igen utan "Email has already been taken",
// och varje test hittar sitt eget mejl i Mailpit.
export function unikEpost(domän = 'example.com') {
  return `kund-${Date.now()}-${Math.floor(Math.random() * 1e6)}@${domän}`;
}
