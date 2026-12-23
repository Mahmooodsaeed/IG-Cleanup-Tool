# Security and privacy

IG Cleanup runs entirely in your browser:

- **Your export is never uploaded.** Files are read with the browser's File API and processed on your device. A Content Security Policy (`default-src 'none'`) makes the browser block every network request from the page.
- **Your password is never needed.** The page has no login. The cleanup script uses the Instagram tab you're already logged in to, and never asks for or reads your password.
- **What's saved:** your lists, your Keep and Done marks, and your theme and speed settings are kept in the browser's `localStorage`. The script keeps finished usernames in `localStorage` on instagram.com until you copy them, for up to 7 days. Anyone who can use that browser profile can see them.
- The online version is served by **GitHub Pages**, which may keep standard server logs of page visits. Your lists are never sent there. There's no analytics and no tracking.

Only paste scripts into the Console that you trust. This one is plain, readable text, shown on the page before you copy it. Get it from the page itself, not from someone who sends it to you.

An Instagram export lists the people you follow. Please don't attach one to a public issue.

## Reporting a vulnerability

Please **don't** put the details in a public issue. If the repository's **Security** tab shows **Report a vulnerability**, use that. Otherwise, open an issue that only says you've found a security problem, and you'll be contacted for the details.
