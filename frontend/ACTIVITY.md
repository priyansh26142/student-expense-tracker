# SpendWise admin activity and feedback

This feature is on the local feature/admin-activity branch. No cloud environment was changed.

## What users see

A prompt below the signed-in dashboard offers optional visit sharing. Sharing starts off. Selecting Allow saves the choice for this account in this browser. Open Give feedback or change activity sharing to switch it off for future visits or leave a rating from 1 to 5 with an optional comment of up to 500 characters. Each account has one current response. A new submission replaces it. Feedback works independently of consent to visit counts.

## Reading Admin

The existing Admin button opens Users, Activity and Feedback. The server checks the session, verified owner ID and MFA enrollment every time. Refresh updates the selected view. Hiding the page or waiting five minutes closes it.

- DAU counts distinct participating accounts today in India. WAU and MAU include today and the previous 6 or 29 calendar days. Until enough days pass, these are partial windows. An opted-in owner also counts.
- A visit means the signed-in dashboard opens, comes back into view or receives a pointer or keyboard action. A passive background tab sends no heartbeat. A visit failure never blocks expense management. These are participation counts. They cannot establish total use by people who decline, block storage or have connection failures.
- The chart shows daily counts for the last 14 days. A dash precedes the earliest recorded visit. Zero means a day with no recorded visits after tracking started.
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

Before any production release, test a separate Amplify preview with temporary accounts. Verify actual hosted session cookies, service-role SQL permissions, the deployment migration, and cross-account access. The local simulations do not establish these cloud results.
