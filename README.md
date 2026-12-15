# 🎭 Spree QA Automation – API and E2E tests with Playwright

[![tests](https://github.com/samolsson1/spree-qa-automation/actions/workflows/tester.yml/badge.svg)](https://github.com/samolsson1/spree-qa-automation/actions/workflows/tester.yml)

My portfolio project in test automation. It tests the open-source e-commerce platform [Spree](https://github.com/spree/spree) with **Playwright** and **TypeScript**, through both the API and the browser.

The whole shop runs in Docker and is rebuilt from scratch on every CI run, so the tests always start from the same state. Every night each test runs five times to catch unstable tests, and a failing test opens a GitHub issue by itself. The project is built step by step, and what is missing is listed at the end.

![A guest buys a kettle: search, cart, checkout, order confirmation and e-mail](docs/images/checkout.gif)

_The checkout flow that BUT-01, BUT-02 and BUT-07 test, from search to the confirmation e-mail._

## 🚀 Tech and architecture

- **Test framework:** Playwright Test, for both API and browser tests
- **Language:** TypeScript in strict mode
- **Environment:** Docker Compose with Spree 6, Postgres, Mailpit (catches all e-mail) and the Next.js storefront
- **CI:** GitHub Actions, which builds the environment and runs all tests on every push and every night
- **Code quality:** ESLint with Playwright's own rules, and Prettier

How the parts talk to each other:

```mermaid
flowchart LR
    subgraph PW[Playwright]
        API[api]
        ADM[admin]
        BUT[storefront]
    end
    subgraph Docker[Docker Compose]
        SF[Storefront<br/>Next.js :3001]
        WEB[Spree 6<br/>API + admin :4000]
        DB[(Postgres 18)]
        MP[Mailpit :8026]
    end
    API -->|Store API| WEB
    ADM -->|browser| WEB
    BUT -->|browser| SF
    SF -->|Store API| WEB
    WEB --> DB
    WEB -->|all e-mail| MP
```

The tests are split into three Playwright projects, one per layer. Each has its own address, so you can run one layer at a time.

## 📂 Project structure

```text
├── tests/api/           API tests: health, products, cart
├── tests/ui/admin/      Admin tests: login
├── tests/ui/butik/      Storefront tests: search, checkout, account
├── tests/support/       Shared test data helpers
├── docker/              The environment: compose file and setup.mjs, which builds and checks everything
├── storefront/          Spree's Next.js storefront (MIT, see NOTICE.md)
├── scripts/             Small CI helpers: bug reports, quarantine, test catalog, summary
├── docs/                Test catalog, decisions and lessons (in Swedish)
├── .github/             The CI pipeline and the bug report form
└── playwright.config.ts Playwright settings and the three projects
```

Test names and code comments are in Swedish, my working language.

## 🧪 What is tested

| ID             | Layer           | What is checked                                                                                                              |
| -------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| API-01         | API             | The health endpoint answers                                                                                                  |
| API-02–04      | API             | Product list, one product's name, price and stock, unknown product gives 404                                                 |
| API-05–06      | API             | A missing or fake API key is rejected                                                                                        |
| API-07–08      | API             | A new cart is empty, two items give the right total                                                                          |
| API-09–10      | API             | A missing cart token, or another customer's token, is refused                                                                |
| UI-01–02       | Admin           | Login works, a wrong password is refused                                                                                     |
| UI-04          | Admin           | A visitor who is not logged in is sent to the login page                                                                     |
| UI-03          | Admin           | After a failed login the form is still there and the e-mail is still filled in                                               |
| BUT-01         | Storefront      | Search, add to cart, the cart shows the right price                                                                          |
| BUT-02         | Storefront      | A full guest checkout, all the way to the order confirmation                                                                 |
| BUT-07         | Storefront      | The order confirmation e-mail arrives (checked via the Mailpit API) with the right order number                              |
| BUT-08         | Storefront      | An empty required address field stops the checkout with an error                                                             |
| BUT-03–04      | Storefront      | Register an account, mismatched passwords are refused                                                                        |
| BUT-05         | Storefront      | A customer created via the API can log in                                                                                    |
| BUT-11         | Storefront      | A wrong password is refused, and the customer stays logged out                                                               |
| BUT-13         | Storefront      | A visitor who is not logged in cannot see the order history                                                                  |
| API-15, BUT-14 | API, Storefront | 🐞 [Known bug](https://github.com/samolsson1/spree-qa-automation/issues/1): an e-mail without a top-level domain is accepted |

25 tests in total. What is planned and why is in the [test catalog](docs/testkatalog.md), and `npm run katalog` fails if the catalog and the tests disagree.

The known bug is **one bug covered by two tests**: API-15 checks the API, and BUT-14 checks what the customer sees. Both are marked `test.fail`: they count as passed while the bug exists, and turn red the day it is fixed. Whether such an address should be refused is a judgement call, and the issue explains my reasoning.

## 🛠️ Getting started

### Requirements

- Node.js 24, Docker Desktop and Git

### Installation

```bash
git clone https://github.com/samolsson1/spree-qa-automation.git
cd spree-qa-automation
npm ci                                       # install the exact package versions
npx playwright install --with-deps chromium  # install the browser the tests use
```

Copy `docker/.env.example` to `docker/.env` and `.env.example` to `.env`, and fill them in. The comments in the files explain each value.

## ▶️ Running the tests

- **Build the environment** from scratch and check that it works (about 2.5 minutes):
  ```bash
  npm run env:setup
  ```
- **Run all tests:**
  ```bash
  npm test
  ```
- **Run one layer** (`api`, `admin` or `butik`):
  ```bash
  npx playwright test --project=api
  ```
- **Stop the environment** when you are done:
  ```bash
  npm run env:stop
  ```

While the environment is running you can open the storefront at http://localhost:3001/us/en, the admin at http://localhost:4000/dashboard and the caught e-mails at http://localhost:8026.

## 🔐 Configuration and secrets

- `.env` files are never committed (they are in `.gitignore`). The repo only has templates, `.env.example`, that explain what to fill in.
- The storefront's API key changes every time the environment is rebuilt. `setup.mjs` reads the new key from the database and saves it in `docker/.env`, so you never copy it by hand.
- In CI, new secrets are generated for every run and hidden in the log. They disappear when the run is done.
- Locally the ports only listen on your own computer (`127.0.0.1`), and all e-mail goes to Mailpit, never to a real inbox.

## ✅ How every test is made

1. Most UI tests are recorded with Playwright's codegen against the running app, then trimmed to the steps that matter
2. No fixed waits: the test waits for something visible, or for the right URL
3. The test is broken on purpose once, to see that it fails for the right reason
4. Tests that create data use unique values, so they can run in parallel
5. `npm run check` (type check, lint, formatting, test catalog and quarantine) must pass

## ⚙️ CI pipeline

Runs on every push to `main`, every pull request and every night:

1. **check** (under half a minute): type check, lint, formatting, catalog and quarantine. If this fails, the tests never start.
2. **tester** (6 to 7 minutes): builds the whole environment on a clean machine and runs all tests.
3. **buggar** (nightly only): keeps GitHub Issues in step with the test results.

The test report is always saved as an artifact under the run. If something fails, the container logs are saved too.

### 🌙 What happens at night

- Every test runs **five times**, to find tests that only fail sometimes.
- A failing test opens **one issue per test ID**, with expected and actual result, how to reproduce it and a link to the exact line of code. If it fails again, the same issue gets a comment instead of a duplicate.
- When the test is green again the issue is labelled, but never closed. A person decides that.
- An unstable test can be put in **quarantine**: it still runs but does not fail the build. It needs an issue and an end date, and `npm run check` fails when the date has passed.

## 📊 Reports and debugging

```bash
npm run report                          # open the HTML report
npx playwright show-trace <trace.zip>   # step through a failed test
```

When a test fails in CI, download `playwright-rapport` from the run's Artifacts and open it the same way.

## 💡 Lessons learned

- **Measure before raising a timeout.** One night 2 of 115 test runs failed and 3 were unstable. The trace showed a fast server but a browser waiting 10 seconds for CPU. Going from 4 to 2 parallel tests in CI gave 115 of 115, and the tests finished faster (233 s instead of 332 s). This was measured in December 2026, before the repo was made public.
- Test the production build of the storefront. In development mode pages are compiled on the first visit, and early clicks did nothing.
- The checkout only saves the address when you leave the address form, so the test waits for the shipping options before moving on.
- A clean machine finds what a local one hides. The first CI run failed on a value that an old local file had been hiding.

More in [docs/lessons.md](docs/lessons.md). Why Spree was chosen: [docs/adr/0001-testobjekt.md](docs/adr/0001-testobjekt.md)

## 🤖 How AI is used

I use an AI assistant (Claude) in this project, the way I would use it at work.

- **I** record most of the UI tests, break tests on purpose to check them, explore the shop for bugs, review the changes and decide what is merged.
- **The AI** helps write code: it trims my recordings and has written much of the API tests, the scripts, the CI setup and the documentation.
- The rules it follows are in [CLAUDE.md](CLAUDE.md). It may never weaken a check to make a test pass.

## 🗺️ Not covered yet

- Only Chromium, not Firefox or WebKit
- Payment uses Spree's built-in Check method, not a real payment provider
- Page objects exist only where several tests share the same steps (login and registration), not for every page
- Next up: saved login between tests, accessibility tests (axe), a small load test (k6) and a typed API client

## 📄 License and credits

My own code is under the [MIT license](LICENSE).

The storefront is Spree's Next.js starter (MIT), and Spree runs from the official image `ghcr.io/spree/spree:6.0.6` (BSD-3-Clause). See [NOTICE.md](NOTICE.md). This project is not affiliated with Spree Commerce.
