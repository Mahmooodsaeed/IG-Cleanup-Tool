# How IG Cleanup works

IG Cleanup is a static, local-first web app: one HTML file with vanilla JavaScript and CSS. It has no framework, no build step, no backend and no runtime dependencies.

## How data flows

```text
 Instagram export (ZIP / JSON)
          │  read locally, never uploaded
          ▼
 Parser ── detects the export format, ignores unrelated files
          │
          ▼
 Normalised lists: followers · following · pending requests
          │
          ▼
 Comparison ── "Don't Follow Back", "Pending Requests", "Your Fans"
          │
          ▼
 You review, Keep some, select a batch
          │
          ▼
 Script generator ── copies a readable script to your clipboard
          │  you paste it yourself
          ▼
 Your Instagram tab ── a small window clicks Unfollow, one account at a time
```

## Key design decisions

**Local-first instead of server-side processing.** Instagram exports are personal data. Processing them in the browser means there's nothing to upload, store or secure on a server. The Content Security Policy (`default-src 'none'`) makes that a guarantee, not just a promise.

**Clicking buttons instead of calling Instagram's API.** An early version called Instagram's internal web API directly. Looking up each account's ID was quickly rate-limited (HTTP 429). Driving the normal profile page avoids those lookups and does exactly what a person would do, which also makes the behaviour easy to understand and check.

**Never click the wrong account.** Suggested accounts on a profile page have the same buttons as the profile itself. The script only looks inside the profile's `<header>`. If the button isn't there, it skips the account instead of guessing.

**Verify every step.** The script confirms it's looking at the exact profile it opened, which matters when similar usernames like `ab` and `abc` come one after another. It re-checks an account that looks already unfollowed, in case the page was still loading. It only counts an account as done once the button has changed to **Follow**.

**Don't lose good data to a bad file.** An export is read into new lists first. The loaded ones are only replaced once something was actually read, and if one file in a ZIP is damaged, the older complete list is kept.

**Normalise input before any logic runs.** Instagram has changed its export structure several times. Every format is converted into the same simple `username → date` lists first, so supporting a new format only touches the parser.

**Mock external systems in tests.** Testing against the real Instagram would depend on logins, rate limits and UI changes, and would unfollow real people. The tests serve a controlled imitation of Instagram's profile pages instead.

## The parts of `index.html`

- **ZIP reader.** Walks the ZIP's central directory and inflates files with the browser's own `DecompressionStream`, so no library is needed.
- **Parser.** `classifyName()` and `classifyJson()` work out which list a file holds. `uname()` finds the username and date in each known format. Unrelated files, such as followed hashtags and received requests, are skipped.
- **Lists.** Everything is redrawn by `render()` from a few `Map`s and `Set`s. `mark()` changes Keep and Done marks and offers Undo.
- **Script generator.** `igRunner()` is an ordinary function that is turned into text and copied with the chosen usernames. It never runs on the page itself.

## The box on Instagram

- It lives in a **shadow root**, so Instagram's styles can't change how it looks, and it follows Instagram's light or dark mode.
- Instagram doesn't allow its pages to be embedded (`X-Frame-Options: DENY`), so profiles open in a **small window** that is docked to the side of the box and follows it.
- It stops on Instagram's "Try Again Later" message, after three profiles in a row without a recognised button, or when the small window is closed.
- Finished usernames are kept in `localStorage` on instagram.com, on the user's own computer, until they're copied or 7 days have passed.

## Tests

`npm test` runs [`tests/e2e.mjs`](../tests/e2e.mjs) (Node.js 20.15 or newer). It:

- loads the sample export and checks the counts
- selects a batch, copies the script, and runs it on a mock Instagram page that has "Requested", "Following" and already-unfollowed profiles
- pastes the results back and checks they're marked done
- checks that sample data never overwrites real saved lists, marks or settings
- builds a realistic export ZIP (split follower files in any order, plus unrelated files) and checks it's read correctly
- opens HTML-only, broken and partly damaged ZIPs and checks that lists you already loaded aren't lost
- runs the script on awkward profiles: suggested accounts with the same buttons, a bio that says "Try Again Later", slow pages, deleted accounts, a real block, the Skip, Pause and Stop buttons, a closed window and a refresh in the middle of a run
- checks Undo, keyboard use and what a returning visitor sees
- fails if the page makes any network request

```sh
npm install
npx playwright install chromium
npm test
```

To use the Chrome you already have instead, skip the second command and run `PLAYWRIGHT_CHANNEL=chrome npm test` (in PowerShell: `$env:PLAYWRIGHT_CHANNEL='chrome'; npm test`).
