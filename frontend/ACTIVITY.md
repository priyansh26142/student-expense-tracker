# SpendWise admin activity and feedback

The feature runs on [SpendWise](https://spendwise-expense-tracker.amplify.app) and AWS preview. See the [production verification record](TESTING.md#production-activity-and-feedback).

## What users see

A prompt below the signed-in dashboard offers optional visit sharing. Sharing starts off. Selecting Allow saves the choice for this account in this browser. Open Give feedback or change activity sharing to switch it off for future visits or leave a rating from 1 to 5 with an optional comment of up to 500 characters. Each account has one current response. A new submission replaces it. Feedback works independently of consent to visit counts.

## Activity range controls

Open **Admin → Activity** and choose **Today**, **Last 7 days**, **Last 14 days** or **Last 30 days**. The selected card turns dark green and the report shows its date range in India time. The default is 14 days. Refreshing or switching admin tabs keeps the selection until the dialog closes.

Every range counts each participating account once. A person who visits on Monday and Tuesday contributes to both daily bars and counts once in the period total. Today shows a count because SpendWise stores visit dates without times. In longer ranges, tap a day for the exact date and count. On a narrow screen, scroll the 30-day chart sideways to see older dates.

Weekly retention remains a separate comparison of two complete seven-day periods ending yesterday. Changing the active-user period leaves those weeks unchanged.

The new migration extends the existing reporting function with a distinct 14-day total and 30 daily counts. It retains the original 14-day trend for older clients. It does not rewrite stored records or change who can access the report.

### Preview checks on 28 December 2026

- All 35 automated tests, lint, the Astro build, SDK transport checks and PostgreSQL checks passed. The local database test used repeats and dates 6, 13, 29 and 30 days ago. The four totals were 1, 2, 3 and 4. Local browser checks also covered partial history and no visits.
- On AWS preview deployment `l1u6pu96tf`, the temporary owner completed an MFA challenge on a fresh sign-in. A student, an unenrolled owner and a signed-out session could not access the report.
- The two temporary accounts produced 1 active user today, 1 in 7 days, 2 in 14 days and 2 in 30 days. These are synthetic results. Tests at 1280 and 375 pixels checked the selected period, start and end dates, every daily count, selecting individual days, keyboard input, refresh and returning from Users. The separate retention example stayed at 50%.
- Cleanup removed both temporary accounts and only their sample records. Deployment `97jzthzsq7` restored the original unset preview owner, so the admin dashboard is hidden after testing.

## Reading Admin

The existing Admin button opens Users, Activity and Feedback. The server checks the session, verified owner ID and MFA enrollment every time. Refresh updates the selected view. Hiding the page or waiting five minutes closes it.

- DAU counts distinct participating accounts today in India. WAU and MAU include today and the previous 6 or 29 calendar days. Until enough days pass, these are partial windows. An opted-in owner also counts.
- A visit means the signed-in dashboard opens, comes back into view or receives a pointer or keyboard action. A passive background tab sends no heartbeat. A visit failure never blocks expense management. These are participation counts. They cannot establish total use by people who decline, block storage or have connection failures.
- A dash precedes the earliest recorded visit. Zero means a day with no recorded visits after tracking started.
- Weekly retention compares the previous two complete seven-day periods ending yesterday in India. The numerator counts accounts seen in both weeks. The denominator counts accounts in the earlier week. No percentage appears until 14 days have elapsed since the earliest available visit, or if the earlier week was empty.
- Feedback shows the latest response per account with a date, newest first, 25 per page. The admin API excludes account IDs, names and emails. Text can still identify its author, so the form advises against entering private information.

## Data handling

Only the new activity_days and product_feedback tables receive writes. No expense, budget or account rows are read for analytics, altered or backfilled. Account references cascade on account deletion. The server derives identity from Auth and the database assigns visit dates. Activity keeps up to 30 day slots per account. A visit can replace a slot from 30 days earlier. An unused slot can retain an older date until overwritten. Reports exclude dates older than the reporting window. Turning sharing off stops new visits in that browser and leaves previous dates in place.

The SQL migration grants only service_role access to the new tables and aggregate routines. Row-level security is on with no direct client policies. The server uses the Amplify backend SDK and environment credentials. No new secrets or IAM changes are included.

## Local verification

Run from frontend after installing dependencies with npm ci. Use a separate test environment without cloud credentials. The PostgreSQL check creates a fresh in-memory database with synthetic roles and records. The SDK check intercepts network requests in its own process.

```powershell
npm test
npm run lint
npm run build
node tests/activity-transport.mjs
$tools = Join-Path $env:TEMP "spendwise-activity-tools"
npm install --prefix $tools --ignore-scripts --no-save @electric-sql/pglite@0.6.4
node tests/activity-postgres.mjs $tools
```

Local results included 30 passing Node tests, lint and an Astro build with placeholder local backend configuration. In-memory SQL checks covered access denial for both client roles, daily deduplication, slot replacement, date windows, retention and feedback. A separate Chrome smoke test used simulated sessions and data with the compiled frontend and actual request handlers. It checked desktop and 375 px layouts, consent, feedback retry, plain-text rendering, admin tabs and failed refresh.

## AWS preview verification on 22 December 2026

[Open preview](https://preview-lzf5--spendwise-expense-tracker.amplify.app). Source 98f51b9 passed 30 tests, lint and the Astro build. Deployment t1mo8039nz applied one migration and skipped five. Deployment 55f0sj70mw used a temporary preview owner, and ei9cvh4rze restored the original unset owner with the same frontend. The admin tabs are therefore unavailable after cleanup. Preview and production use separate accounts and databases.

- A regular test user declined sharing and sent feedback. Updating a 3/5 rating to 5/5 replaced the earlier response. The admin response contained only rating, comment and date. Invalid ratings and mismatched account submissions failed.
- No visit appeared before opt-in. Refreshing on the same day produced a single visit. Opting out persisted across reloads. The initial report withheld a retention percentage until enough history existed.
- Synthetic dates for just the two temporary users gave DAU 1, WAU 1 and MAU 2. One of the two earlier accounts returned, so retention was 50%. These are test figures. Chrome showed 14 day markers on desktop and at 375 px with no horizontal overflow.
- Signed-out, student and unenrolled owner sessions could not read either report. The verified temporary owner enrolled an authenticator, then signed in again and completed MFA. The directory responses prohibited caching. Both new tables had row-level security. Neither anonymous nor authenticated roles held direct table permissions or execute access to the reporting and visit functions. Amplify automatic SQL lint did not run because its local PostgreSQL tool was unavailable.
- A synthetic expense and budget persisted after reload. The owner dashboard did not inherit them. Cleanup removed both temporary accounts, six activity rows, one response, one expense and one budget. All new tables were empty. The existing preview registration checksum matched the baseline.
- The restored preview served the same compiled entry script as the tested package. The health endpoint returned 200, six migrations appeared in the ledger and signed-out requests returned no data. Production still served vsjz81z5i4 on the same branch with unchanged registration, expense and budget checksums. No new analytics tables appeared in production. Registration checksums covered IDs, names, emails and verification flags only.
