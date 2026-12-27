# Install SpendWise on your phone

Start at the [live SpendWise website](https://spendwise-expense-tracker.amplify.app/). Use your existing account to access the same expenses and budgets. If you installed the preview earlier, install the live site separately. The preview icon still opens the test environment.

## Install

- **Android** — Open the live link in Chrome outside any messaging app. Tap **Install SpendWise** and confirm the browser prompt. If the prompt is unavailable, use Chrome’s menu and choose the install option under **Add to Home screen** or **Install and create shortcut**. A shortcut alone may open a browser tab.
- **iPhone** — Open the live link in Safari. Tap **Share**, choose **Add to Home Screen**, enable **Open as Web App** if shown and tap **Add**.
- Launch SpendWise from its icon. The install button should disappear in standalone mode. You may need to sign in again.

<img src="../docs/images/pwa-android-install.png" alt="Install SpendWise below the Android sign-in form" width="30%"> <img src="../docs/images/pwa-iphone-guide.png" alt="Home Screen steps in the iPhone installation guide" width="30%"> <img src="../docs/images/pwa-android-offline.png" alt="Reconnect and retry screen without financial information" width="30%">

These screenshots show the live site in mobile browser emulation.

## Data and connectivity

The manifest starts the app at the root without query parameters. The service worker handles only a clean root navigation. It ignores API calls, reset links with query parameters, other origins, downloads and writes. It bypasses the HTTP cache for that navigation so an old HTML response cannot mask an outage. If the network fails, the worker returns a static reconnect page. HTTP errors from the server pass through unchanged.

Initial setup requires a successful online visit. The PWA adds no offline account storage or background write queue. Existing session cookies and browser-specific activity preferences still apply. If a save fails, reconnect and check the latest data before retrying.

## Production verification · 28 December 2026

Amplify deployed [dcc3aea](https://github.com/priyansh26142/student-expense-tracker/commit/dcc3aea9b7d236852e68dea3893686df3ccf1cd6) as `gaoc3yivuy` on the existing production branch. All six SQL definitions matched the migration ledger. Amplify skipped them all. The owner setting, email verification and MFA configuration remained unchanged.

- A clean install, 33 automated tests, ESLint, the SDK transport checks, in-memory PostgreSQL checks and the production build passed.
- The website and backend health endpoint returned HTTP 200. The published JavaScript, stylesheet, manifest, worker and PNG icons matched the release package.
- Chrome with Android emulation reported no installation errors and fired the native install event. WebKit with an iPhone profile displayed the Safari instructions. Both engines passed the connection notice and simulated standalone checks. Chrome displayed the offline page with no account information and recovered after reconnection.
- A temporary verified student saved a ₹73.25 purchase and ₹500 budget, signed back in and confirmed the ₹426.75 balance and one-row CSV. After reconnection, editing the purchase to ₹80 left ₹420. Deleting the test purchase restored an empty list.
- Visit sharing started off, same-day visits counted once and opting out persisted. A revised rating replaced the earlier response. Requests for Users, Activity and Feedback returned 401 when signed out and 403 for the student. The owner MFA success test used preview.
- Cleanup removed the temporary user and remaining test records. Before and after checksums matched for registration IDs, names, emails and verification flags, and for all fields in expenses, budgets, activity and feedback.

## Preview test record · 28 December 2026

- **Local** — All 33 automated tests, ESLint and the Astro production build passed. Run `npm test`, `npm run lint` and `npm run build` from the frontend directory. Tests cover PNG dimensions, standalone launch, request exclusions, HTTP error handling and the offline response.
- **Hosted preview pnfimh6x9b** — Two disposable accounts exercised sign-in, MFA enrollment and a fresh authenticator challenge. A student and an unenrolled owner received 403 for restricted activity and feedback views. Signed-out report requests received 401. The enrolled owner could view the reports. A student could opt in, opt out and update a rating. Two synthetic histories produced 50% retention. The second account did not inherit the first account’s expenses or budget.
- **Spending workflow** — A ₹73.25 purchase against a ₹500 budget left ₹426.75. Daily and weekly views and CSV export worked. Changing the purchase to ₹80 left ₹420 after signing out and back in. The purchase was then deleted. The signed-in Chrome test also passed offline reload and retry with empty Cache Storage.
- **Cleanup dhx3q4wzl3** — Removed both temporary users, six synthetic visits, one rating and one budget. Restored preview’s unset owner setting. Only the original preview registration remained.
- **Final preview byzi9oubc9** — The last change bypassed the HTTP cache on root launches. The JavaScript, manifest, worker and icons matched the local build. The health endpoint returned 200. The database retained all six migrations. Signed-out activity, feedback and participation requests returned no private data. Admin is unavailable after restoring the unset preview owner.
- **Mobile browser tests** — Chrome with Android emulation returned no installability errors and fired its install event. Prompt dismissal and standalone state were simulated. Chrome and WebKit with an iPhone profile showed the correct installation instructions, connection notice, registration and password reset screens. Chrome passed offline navigation and retry against AWS. WebKit’s automated offline mode returned a browser error on AWS. Stopping a local server serving the same package confirmed the offline screen and successful retry in both engines.
- **Production comparison** — The deployment ID, database branch and checksums for selected registration fields (ID, name, email and verification flag), complete expense rows and complete budget rows matched before and after testing. No production deployment or database write was performed.

## Remaining device checks

No physical Android or iPhone installation was performed. Confirm the icon, standalone launch, cold offline launch after the first online visit and reconnection on actual devices. The temporary accounts used the Amplify CLI. The PWA checks did not send external verification or reset emails.
