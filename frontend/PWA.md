# Install SpendWise on your phone

Start at the [live SpendWise website](https://spendwise-expense-tracker.amplify.app/). Use your existing account to access the same expenses and budgets. If you installed the preview earlier, install the live site separately. The preview icon still opens the test environment.

## Install

- **Android** — Open the live link in Chrome outside any messaging app. Tap **Install SpendWise** and confirm the browser prompt. If the prompt is unavailable, use Chrome’s menu and choose the install option under **Add to Home screen** or **Install and create shortcut**. A shortcut alone may open a browser tab.
- **iPhone** — Open the live link in Safari. Tap **Share**, choose **Add to Home Screen**, enable **Open as Web App** if shown and tap **Add**.
- Launch SpendWise from its icon. The install button should disappear in standalone mode. You may need to sign in again.

## Data and connectivity

The manifest starts the app at the root without query parameters. The service worker handles only a clean root navigation. It ignores API calls, reset links with query parameters, other origins, downloads and writes. It bypasses the HTTP cache for that navigation so an old HTML response cannot mask an outage. If the network fails, the worker returns a static reconnect page. HTTP errors from the server pass through unchanged.

Initial setup requires a successful online visit. The PWA adds no offline account storage or background write queue. Existing session cookies and browser-specific activity preferences still apply. If a save fails, reconnect and check the latest data before retrying.

## Preview test record · 28 December 2026

- **Local** — All 33 automated tests, ESLint and the Astro production build passed. Run `npm test`, `npm run lint` and `npm run build` from the frontend directory. Tests cover PNG dimensions, standalone launch, request exclusions, HTTP error handling and the offline response.
- **Hosted preview pnfimh6x9b** — Two disposable accounts exercised sign-in, MFA enrollment and a fresh authenticator challenge. A student and an unenrolled owner received 403 for restricted activity and feedback views. Signed-out report requests received 401. The enrolled owner could view the reports. A student could opt in, opt out and update a rating. Two synthetic histories produced 50% retention. The second account did not inherit the first account’s expenses or budget.
- **Spending workflow** — A ₹73.25 purchase against a ₹500 budget left ₹426.75. Daily and weekly views and CSV export worked. Changing the purchase to ₹80 left ₹420 after signing out and back in. The purchase was then deleted. The signed-in Chrome test also passed offline reload and retry with empty Cache Storage.
- **Cleanup dhx3q4wzl3** — Removed both temporary users, six synthetic visits, one rating and one budget. Restored preview’s unset owner setting. Only the original preview registration remained.
- **Final preview byzi9oubc9** — The last change bypassed the HTTP cache on root launches. The JavaScript, manifest, worker and icons matched the local build. The health endpoint returned 200. The database retained all six migrations. Signed-out activity, feedback and participation requests returned no private data. Admin is unavailable after restoring the unset preview owner.
- **Mobile browser tests** — Chrome with Android emulation returned no installability errors and fired its install event. Prompt dismissal and standalone state were simulated. Chrome and WebKit with an iPhone profile showed the correct installation instructions, connection notice, registration and password reset screens. Chrome passed offline navigation and retry against AWS. WebKit’s automated offline mode returned a browser error on AWS. Stopping a local server serving the same package confirmed the offline screen and successful retry in both engines.
- **Production comparison** — The deployment ID, database branch and checksums for selected registration fields (ID, name, email and verification flag), complete expense rows and complete budget rows matched before and after testing. No production deployment or database write was performed.

## Remaining device checks

No physical Android or iPhone installation was performed. Confirm the icon, standalone launch, cold offline launch after the first online visit and reconnection on actual devices before distributing. The registered test accounts used the preview CLI. No external verification email or password reset email was sent.
