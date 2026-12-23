# Contributing to IG Cleanup

Thanks for helping! IG Cleanup is deliberately simple: one HTML file with plain CSS and JavaScript, no framework, no runtime dependencies and no build step. Please keep it that way.

## Run it locally

Open `index.html` in a browser and click **Try it with made-up sample data** in step 2.

## Before you open a pull request

1. **Run the tests** (Node.js 20.15 or newer). They use a mock Instagram and never touch the real one. Add a case when you fix a bug or add an export format.
   ```sh
   npm install
   npx playwright install chromium
   npm test
   ```
2. **Check both themes** (moon button) and a **phone width** (about 390 px).
3. If the page or the box changed visibly, **regenerate the screenshots**: `npm run screenshots`.
4. Add a line to `CHANGELOG.md`.

Every push and pull request runs the tests (`.github/workflows/tests.yml`). A push to `main` is published to <https://mahmooodsaeed.github.io/IG-Cleanup-Tool/> by GitHub Pages.

## Code notes

- Read [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) first.
- `igRunner()` is copied as text into the script people paste on Instagram. It can't use anything outside itself, and it should stay readable.
- The script must never click a button unless it's sure whose button it is. When in doubt, skip the account.
- The page must not make any network request. The Content Security Policy blocks them, and the tests check it.
- Escape anything that comes from a file with `esc()` before it goes into `innerHTML`.

## Reporting bugs

Use the issue templates. Please **never** attach your real Instagram export: it lists the people you follow.
