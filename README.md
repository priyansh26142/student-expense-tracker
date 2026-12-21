# SpendWise | Student Expense Tracker

[Open SpendWise](https://spendwise-expense-tracker.amplify.app) · [Setup and demo](frontend/README.md) · [Admin dashboard](#admin-dashboard) · [Testing results](#testing-results)

**AWS project submission** · [Project report (PDF)](docs/SpendWise-AWS-Project-Report.pdf) · [Download the PowerPoint presentation](docs/SpendWise-AWS-Presentation.pptx?raw=true)

SpendWise helps students track spending in Indian rupees. Create an account, enter a purchase, and refresh the page to see the saved entry. The dashboard shows total spending, transaction count, and the category with the highest spend. You can filter the list, edit a purchase, or confirm its deletion.

**First visit** — Choose **Create account** and open the verification link sent to your inbox. Use an email address you can access. Production has its own users and database, so preview accounts and sample expenses do not carry over.

**Forgot your password?** Select **Forgot password?** on the sign-in page, open the single-use link sent to your account, then choose a new password. An enrolled authenticator is still required after a reset.

![SpendWise dashboard with sample student expenses](frontend/screenshots/dashboard.png)

## How it works

- React and Vite provide the responsive interface hosted by AWS Amplify Gen 3 in Mumbai.
- Amplify Auth manages email and password sign-in. The browser uses the Amplify Data API to read and write expenses.
- PostgreSQL assigns the owner from the signed-in session. Row-level security restricts each account to its own expenses.
- The [database migrations](frontend/migrations) must run together in order. The final migration revokes anonymous access and adds the ownership policy.

## Admin dashboard

The designated owner must verify their email and complete **Set up admin MFA** before opening **Admin**. Scan the SpendWise QR code in an authenticator app and store the backup codes privately. This setup is separate from AWS Builder ID.

The read-only directory shows names, email addresses and verification status for up to 25 accounts per page. The owner can refresh the list. Each student's expenses stay private.

The Astro endpoint at `/api/directory` checks the session, email verification and permanent owner ID on every request. The directory closes when the tab is hidden or after five minutes. See [how the server checks access](frontend/README.md#owner-dashboard).

### Desktop and mobile views

Both screenshots show temporary AWS preview accounts, including one verified address and one unverified address. The test accounts have since been removed.

<img src="docs/images/admin-desktop.png" alt="Desktop Admin directory with two sample accounts and their email verification status" width="68%"> <img src="docs/images/admin-mobile.png" alt="Mobile Admin directory showing the same two sample accounts" width="28%">

## Testing results

| Environment | Check | Observed result |
| --- | --- | --- |
| Local | Automated tests and lint | All 15 tests passed. ESLint reported no issues. |
| Local | Password recovery | Mailpit received a reset link. The old password and reused link failed. MFA stayed enabled after reset. |
| AWS preview | Admin MFA | Password alone and invalid codes failed to unlock the directory. A valid authenticator code worked. A backup code worked once. |
| AWS preview | Sign-in and expense management | A wrong password was rejected. Added and edited expenses persisted after reload and sign-in. Totals, category filters and deletion worked as expected. |
| AWS preview | Expense isolation | A second account could neither read nor change the first account's expense. Anonymous requests returned HTTP 401. |
| AWS preview | Admin access | Only the verified owner saw **Admin** and loaded the directory (HTTP 200). A regular user received HTTP 403. Requests before sign-in and after sign-out returned HTTP 401. |
| AWS preview | Admin interface | Refresh, page reload, mobile layout and sign-out passed. |
| Production | Public access | The website returned HTTP 200. An anonymous directory request returned HTTP 401 with an empty JSON object and a `no-store` cache policy. |

Signed-in admin and expense workflows were tested on preview. The production checks did not cover email delivery. See the [deployment and testing log](frontend/TESTING.md) for the individual runs.

## Run locally

Use Node.js 24 or newer, npm, AWS CLI v2 with Amplify Gen 3, and Docker. The application and backend configuration are both in [frontend](frontend/).

```sh
cd frontend
npm ci
npm test
npm run lint
npm run build
aws amplifygen3 local run
```

Open the address printed by the CLI. The local stack supplies the backend URL and publishable key at startup. Use sample data for the demo.

[Sign-in screen](frontend/screenshots/login.png) · [Mobile dashboard](frontend/screenshots/mobile.png)
