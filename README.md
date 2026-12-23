<div align="center">

<img src="docs/logo.svg" width="96" height="102" alt="IG Cleanup's little robot, waving">

# IG Cleanup

**Clean up your Instagram, without handing over your password.**<br>
See who doesn't follow you back, cancel old follow requests and unfollow in safe, slow batches. It all happens in your own browser.

### [▶ Open IG Cleanup](https://mahmooodsaeed.github.io/IG-Cleanup-Tool/)

[Features](#features) · [Screenshots](#screenshots) · [Use it](#use-it) · [Staying safe](#staying-safe) · [Privacy](#privacy) · [FAQ](#faq) · [Support](#-support)

[![Open IG Cleanup](https://img.shields.io/badge/open-IG%20Cleanup-6d5dfc)](https://mahmooodsaeed.github.io/IG-Cleanup-Tool/)
![License: MIT](https://img.shields.io/badge/license-MIT-6d5dfc)
![No build step](https://img.shields.io/badge/build-none-5ab8ff)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-f3b54a)
![Files stay on your device](https://img.shields.io/badge/uploads-none-1fa971)
[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-Patreon-6B4F3A?logo=patreon&logoColor=white)](https://www.patreon.com/Moodisaeed/posts/buy-me-coffee-177606544)

<img src="docs/screenshots/hero.webp" alt="IG Cleanup listing 77 accounts that don't follow back, all selected, with a button to remove them. The usernames are blurred." width="100%">

</div>

IG Cleanup is a single web page. You open Instagram's official data export in it, choose who to remove, and it gives you a small script that unfollows those accounts slowly in your own logged-in Instagram tab. There's no server, no login and no third-party app.

**[Open IG Cleanup](https://mahmooodsaeed.github.io/IG-Cleanup-Tool/)** and follow the steps on the page. Not ready yet? Click **Try it with made-up sample data** in step 2 to look around first.

## Features

**Find who to remove**
- **Who doesn't follow you back.** Compares your following and followers lists.
- **Old follow requests.** Lists every request you sent to a private account that was never accepted, even from years ago.
- **Search and sort** your followers, following, pending requests and fans (people who follow you that you don't follow back).

**Stay in control**
- **Keep** protects an account, so it's never removed. **Done** marks the ones you've finished.
- **Undo** every change, or take back a single mark later.
- **Pick up where you left off.** Your lists and marks are saved in your browser, and they're the first thing you see when you come back.

**Remove them slowly and safely**
- The script opens each profile and clicks **Requested → Unfollow** or **Following → Unfollow**, with random pauses, like a person would.
- A box on Instagram shows **live progress**: the result for each account, who's next, and the time left. You can move and resize it.
- **Skip** the next account, **Pause** or **Stop** at any time.
- It **stops by itself** when Instagram shows "Try Again Later", and it only counts an account once the button has really changed.
- Refreshed Instagram by accident? Paste the same script again and it carries on.

**Everything else**
- **Private by design:** the browser blocks the page from connecting to the internet, and it never asks for your password.
- **Light and dark mode**, phone layout and full keyboard use.
- **Free and open source**, with no sign-up, ads or limits.

## Screenshots

**The script at work.** The box shows what's happening, and each profile opens in a small window attached to it.

<img src="docs/screenshots/box-running-dark.webp" alt="The IG Cleanup box on Instagram: next account in 28 seconds, with Skip, Pause and Stop buttons, progress and a list of finished accounts, next to a small window with a profile" width="100%">

| Your first visit | Coming back: your lists come first |
|---|---|
| <img src="docs/screenshots/start-light.webp" alt="The start page with the first step: asking Instagram for your follower lists"> | <img src="docs/screenshots/returning-dark.webp" alt="Steps 1 and 2 folded to one line each, with the lists right below"> |
| **Follow requests that were never accepted** | **Keep someone, with Undo** |
| <img src="docs/screenshots/pending-light.webp" alt="The Pending Requests tab, oldest first"> | <img src="docs/screenshots/undo-dark.webp" alt="A message saying an account was kept, with an Undo button"> |
| **Choose a speed and copy the script** | **Finished, ready to copy** |
| <img src="docs/screenshots/script-light.webp" alt="Step 4 with three speeds, the Copy Cleanup Script button and the instructions"> | <img src="docs/screenshots/box-finished-light.webp" alt="The box after cancelling follow requests: 7 removed, 1 already gone, and a Copy List button"> |

**On a phone**

<p>
<img src="docs/screenshots/mobile-start.webp" width="24%" alt="The start page on a phone">
<img src="docs/screenshots/mobile-lists.webp" width="24%" alt="Coming back on a phone, with the totals">
<img src="docs/screenshots/mobile-selected.webp" width="24%" alt="Fifty accounts selected on a phone">
<img src="docs/screenshots/mobile-pending.webp" width="24%" alt="Pending requests on a phone">
</p>

> The picture at the top is a real list with the usernames blurred. In all the others, every account is made up and the Instagram page behind the box is a stand-in. Regenerate those with `npm run screenshots`.

## Use it

| Step | What you do |
|---|---|
| **1. Get your data** | Instagram → Settings → Accounts Center → Your information and permissions → **Download your information** → *Some of your information* → **Followers and following**. Set **Date range: All time** and **Format: JSON**. |
| **2. Open it** | Drop the ZIP file Instagram emails you onto the page. You don't need to unzip it. |
| **3. Choose** | Browse "Don't Follow Back" or "Pending Requests", click **Keep** on anyone you want to keep, then click **Select the Next 50**. |
| **4. Run** | Click **Copy Cleanup Script**. On instagram.com (desktop Chrome or Edge), open the Console (`Ctrl+Shift+J`, or `Cmd+Option+J` on Mac), paste, press Enter, then click **Start** in the box that appears. If Chrome warns about pasting, type `allow pasting` and press Enter first. |
| **5. Tick off** | Click **Copy List** in the box and paste the usernames back into the page, so it knows where you left off. |

> **"All time" and "JSON" matter.** With a shorter date range, older followers are missing and the tool would wrongly say they don't follow you back. The HTML format can't be read.

**On a phone:** steps 1 to 3 work. Step 4 needs a computer, because only desktop browsers have the Console. You can also use the lists to unfollow by hand.

**Offline or on your own computer:** click the green **Code** button → **Download ZIP**, unzip it, open the **`IG-Cleanup-Tool-main`** folder and double-click **`index.html`**. It works without an internet connection.

**Step-by-step guides:** [pending follow requests](https://mahmooodsaeed.github.io/IG-Cleanup-Tool/guides/pending-follow-requests/) · [who doesn't follow you back](https://mahmooodsaeed.github.io/IG-Cleanup-Tool/guides/not-following-back/) · [downloading your data](https://mahmooodsaeed.github.io/IG-Cleanup-Tool/guides/download-instagram-data/) · [are unfollow apps safe?](https://mahmooodsaeed.github.io/IG-Cleanup-Tool/guides/are-unfollow-apps-safe/)

## Staying safe

Instagram limits how fast anyone can unfollow. Going too fast gets you a temporary **"Try Again Later"** block.

- Use the **Balanced** speed (20–40 seconds between accounts) or **Careful** speed.
- Do **40–60 accounts per run** and **2–3 runs a day**.
- The script stops by itself if Instagram shows a warning. If that happens, stop for the day.
- Look through your selection before you run it. The tool can't undo an unfollow.

> ⚠️ Automating actions is against Instagram's Terms of Use. This tool keeps things slow and human-like, but use it at your own risk. For zero risk, use the lists to unfollow by hand.

## Privacy

- The whole tool is one file, [`index.html`](index.html). You can read every line.
- A Content Security Policy (`default-src 'none'`) makes the browser block **every** network request from the page, so your export can't be uploaded even by accident.
- The cleanup script runs inside your own Instagram tab, using the login you already have. It never asks for or reads your password, and it doesn't send data anywhere.
- Your lists and Keep/Done marks are saved in your browser's local storage, on your computer only. Use **Change File** → **Clear Loaded Lists** to remove the lists. The script keeps finished usernames in your browser until you copy them, for up to 7 days, so a refresh can't lose them.

More in [SECURITY.md](SECURITY.md).

## FAQ

**How do I see who doesn't follow me back on Instagram without giving my password?**
Download your "Followers and following" data from Instagram (Settings → Accounts Center → Your information and permissions → Download your information), then open the ZIP in [IG Cleanup](https://mahmooodsaeed.github.io/IG-Cleanup-Tool/). It lists everyone you follow who doesn't follow you back. Nothing is uploaded and you never type your password.

**How do I cancel all my pending follow requests on Instagram?**
IG Cleanup reads the requests you've sent from the same export and lists them in the "Pending Requests" tab. Select them, and the generated script cancels them one by one in your own Instagram tab, at a slow, random pace.

**Is there a safe way to mass unfollow on Instagram?**
No method is completely risk-free, because automating actions is against Instagram's Terms of Use. IG Cleanup keeps the risk low: it works in small batches (about 50 per run), waits a random time between accounts and stops as soon as Instagram shows "Try Again Later". You can also use the lists to unfollow by hand.

**How is this different from unfollow apps?**
Most unfollow apps ask for your Instagram password or full account access, which hands your account to someone else's server. IG Cleanup is a single open-source web page that runs in your browser and never needs either.

**Is it free?**
Yes. It's free and open source under the MIT licence, with no sign-up, ads or limits.

## Supported export formats

- the classic format (`string_list_data` with `value` / `href`)
- the newer format where the username is in `title`
- the 2026 format with `label_values` (`Username`, `URL`)
- ZIP files, unzipped folders or individual JSON files, including renamed copies like `following (1).json`
- large accounts whose followers are split into `followers_1.json`, `followers_2.json`, …

Instagram can change its export without notice. If yours doesn't load, please [open an issue](https://github.com/Mahmooodsaeed/IG-Cleanup-Tool/issues/new?template=export_format.md) with the message the page shows. **Don't upload your actual export file.**

## Limitations

- Instagram can change its export format or website at any time, which may break parsing or the button clicking until the tool is updated.
- The script looks for Instagram's English button labels. Switch Instagram to English while running it.
- The lists are a snapshot from the day of your export. Download a fresh export to see current numbers.

## Project layout

```text
index.html              the whole app: page, parser and script generator
guides/                 step-by-step guides
sample-data/            made-up export files for trying and testing
tests/e2e.mjs           end-to-end test with a mock Instagram (npm test)
tools/screenshots.mjs   regenerates the README screenshots (npm run screenshots)
docs/                   screenshots, logo and architecture notes
.github/workflows/      runs the tests on every push
```

It's one HTML file with plain CSS and JavaScript: no framework, no build step, no backend and no runtime dependencies. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how it works, [CHANGELOG.md](CHANGELOG.md) for what's new and [CONTRIBUTING.md](CONTRIBUTING.md) to help out.

## ☕ Support

If IG Cleanup saved you time, you can [buy me a coffee](https://www.patreon.com/Moodisaeed/posts/buy-me-coffee-177606544). It's a one-time tip on Patreon, no subscription.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-Patreon-6B4F3A?style=for-the-badge&logo=patreon&logoColor=white)](https://www.patreon.com/Moodisaeed/posts/buy-me-coffee-177606544)

## License

[MIT](LICENSE) © 2026 Mahmood Saeed

*IG Cleanup is an independent project. It is not affiliated with, endorsed by or sponsored by Instagram or Meta. "Instagram" is a trademark of Meta Platforms, Inc.*
