# Changelog

## 1.1.0 (2026-12-23)

**The box on Instagram**
- **Redesigned.** It's bigger, opens in the middle of the page, and can be moved and resized. It follows Instagram's light or dark mode, and the robot keeps you company.
- **Live activity:** the result for each account, progress, who's next and the time left. No need to watch the Console.
- **Skip** the next account, or **Pause** and resume.
- **Copy List** button for the finished usernames.
- **Side by side:** each profile opens in a small window attached to the box.
- **Refresh-proof:** Instagram asks before a run is lost, finished usernames are kept until you copy them, and pasting the same script again carries on where it stopped.

**The page**
- **Your lists come first** when you come back: finished steps shrink to one line.
- **Undo** for every Keep and Done change, and single marks can be removed.
- The bar with the number of selected accounts stays in view while you scroll.
- A file can be dropped anywhere on the page, and the script preview starts closed.
- Buttons and labels are capitalized consistently.

**Fixed**
- **Wrong account:** the script could click a suggested account's button instead of the profile's own.
- **Wrongly marked as done:** slow pages, or a bio saying "User not found", could count an account as finished while you still followed it.
- A run that stopped early, for example on "Try Again Later", ended with a green "Finished".
- Opening an HTML export or a broken ZIP wiped the lists that were already loaded.
- One damaged file in a ZIP stopped the others from loading.
- Pasting other text into step 5 saved words as usernames.
- The finished usernames were white on white in Instagram's dark mode.
- Trying the sample data changed your saved speed and batch size.
- The keyboard lost its place when the list was redrawn, and could reach locked steps.
- The page now says so when the browser can't save your lists or marks.

**Repository**
- New README, logo and screenshots with made-up accounts, architecture notes, issue templates, and tests on every push.

## 1.0.0 (2026-09-19)

First public release.

- Who doesn't follow you back, pending requests, all following and your fans, from Instagram's own data export.
- Keep and Done marks, saved in the browser.
- A readable script that unfollows or cancels requests slowly in your own Instagram tab.
- Three speeds, sample data, light and dark mode.
- Later additions: step-by-step guides, search engine tags and link previews.
