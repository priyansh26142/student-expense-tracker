# SpendWise | Student Expense Tracker

[Open the live application](https://spendwise-expense-tracker.amplify.app) · [Open the AWS Amplify preview](https://preview-lzf5--spendwise-expense-tracker.amplify.app)

Students can record expenses in Indian rupees, edit the amount, description, date or category, filter history and remove individual purchases. The overview shows the all-time total, number of entries and category with the highest total spend. Filtering changes the list only.

## Architecture

The React frontend runs in the browser. Vite bundles it for AWS Amplify Gen 3 Hosting. Amplify Auth handles email and password sessions. The Amplify client calls the Data API with the current session. PostgreSQL assigns ownership using `auth.uid()` and enforces row-level security on reads and writes. The client sends only the four editable fields. Amounts are stored as decimal numbers and summed in integer paise.

Production requires email verification. Open the link in your email before signing in. Production and preview have separate accounts and expenses. The preview allows self-registration without verifying email addresses. Use sample expenses for demonstrations. This project does not connect to a bank or process payments.

## Owner dashboard

After enrolling MFA and signing in with the designated verified account, choose **Admin** beside **Sign out**. The read-only directory shows account names, email addresses and verification status, 25 accounts at a time. The window closes when the tab is hidden or after five minutes. It does not grant access to other users' expenses.

Astro serves the React entry page and a server endpoint at `/api/directory`. Each request uses Amplify Auth to validate the session cookie and check email verification, authenticator enrollment and the permanent account ID before invoking the server admin SDK. The endpoint never accepts a client-supplied role or owner ID. Directory responses disallow caching.

The server reads a single verified user ID from the environment-specific Amplify secret `SPENDWISE_OWNER_ID`. Without that setting access is denied. Never commit the ID or place it in a public build variable. Account recreation changes the ID. A new owner requires an explicit secret update and redeployment.

## Password recovery and admin MFA

Sign in with a SpendWise account, separate from AWS Builder ID. Use **Forgot password?** to request a single-use link. After a reset, sign in with the new password and the enrolled second factor, if any. The app removes reset tokens from the address bar and does not log them.

A verified owner sees **Set up admin MFA** before the directory becomes available. Enter the current SpendWise password, scan the QR code with an authenticator app, save the backup codes securely and enter a six-digit code. Enrollment closes other sessions. Later sign-ins accept an authenticator code or a single-use backup code. The server checks verified ownership and MFA enrollment for each directory request. Never share the QR code, manual setup key or recovery codes.

The temporary preview owner was removed after testing. The directory stays closed without a designated owner. Preview and production accounts are separate. Production requires verified email and uses the existing owner ID. Publishing does not enroll the owner automatically.


## Demo

1. Select **Create account**, enter your name and email, and choose a unique password of at least eight characters. For production, verify your email using the link in your inbox.
2. Add a Food expense of ₹79.50 for campus lunch. Refresh the page to see that it persists.
3. Edit the amount to ₹125.25. Add a ₹20 Transport expense. The dashboard should show ₹145.25, two entries and Food.
4. Filter by Transport, return to all categories, and sign out. Sign in again to check the saved history.
5. Select **Delete** and confirm to remove a sample entry.

## Local development

Use Node.js 24 or later, npm, AWS CLI v2 with Amplify Gen 3 and a running Docker engine. From the folder containing `amplify.jsonc` run

```sh
npm ci
npm test
npm run lint
npm run build
aws amplifygen3 local run
```

Open the development URL printed by the CLI. The local stack has separate users and data. The CLI supplies the backend URL and publishable key to Vite. A standalone build without these values only shows setup guidance.

## Preview deployment

The preview command checks the existing preview branch, runs tests and lint, builds with its public backend configuration and uploads the .amplify package. The GitHub production build runs npm ci and npm run build under frontend and publishes the .amplify directory. On Windows, build.mjs limits the Astro adapter dependency trace to this standalone project. Recheck that workaround when updating adapter-astro.

With credentials for the project account in ap-south-1, run these commands from the same folder.

```sh
aws amplifygen3 app list
npm run deploy:preview
aws amplifygen3 migration list --env preview
```

Keep the entire ordered migration history. The fourth migration revokes the original anonymous permissions and restricts access to the signed-in owner. Apply all migrations before using the app. Never modify applied migrations. Keep local state, secret files and credentials out of version control.

## Spending analytics

Open **Analytics** beside **Overview** after signing in to [SpendWise](https://spendwise-expense-tracker.amplify.app). Choose a month with the arrows or dropdown. All views use your own recorded expenses, including purchases beyond the first page of the history.

- The ring chart groups spending by category. Select a category in the legend to highlight it.
- Monthly shows six calendar months ending in the selected month. Weekly uses Monday through Sunday within that month. Daily includes dates with no expenses. Select a bar to see the amount.
- The daily average divides monthly spending by elapsed calendar days, including today for the current month and all days for earlier months.
- Set a positive monthly budget in rupees. Editing or removing a budget leaves expenses unchanged. The database keeps a separate limit per account and month under row-level security.
- Download a UTF-8 CSV for the selected month or all expenses. The file contains date, category, description and amount in INR. Keep downloaded files private.

The fifth migration creates the monthly budget table and its access rules. Both preview and production have all five migrations. For releases that change the database, verify the migration list and ledger before and after deployment. The analytics release used a clean prebuilt Astro package from the tracked frontend tree, with the production backend configuration and migration files.
