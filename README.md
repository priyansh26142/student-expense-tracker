# SpendWise | Student Expense Tracker

[Open SpendWise](https://spendwise-expense-tracker.amplify.app) · [Project report (PDF)](docs/SpendWise-AWS-Project-Report.pdf) · [PowerPoint presentation](docs/SpendWise-AWS-Presentation.pptx?raw=true) · [Setup and demo](frontend/README.md)

SpendWise helps students track spending in Indian rupees. Add a purchase, edit its amount or confirm a deletion. The dashboard shows the total, the number of purchases and the category with the highest spending. Filtering the list keeps the overall totals in view.

**Try the live app.** Choose **Create account**, verify your email using the link in your inbox and sign in. Add two purchases in different categories, refresh the page and check the total. Each account has its own expense history.

![SpendWise dashboard showing a sample bus ticket and lunch totaling ₹145.25](docs/images/dashboard.jpg)

The screenshots on this page come from a local copy of the current interface with sample data. The dashboard above shows the owner’s view. Students see the same expense tools without the **Admin** button.

## Forgot Password

1. Select **Forgot password?** on the [sign-in screen](docs/images/sign-in.jpg).
2. Enter the email address for your SpendWise account and select **Send reset link**.
3. Open the single-use link and choose a password with at least eight characters. Enter it again to confirm.
4. Sign in with the new password. An account with multi-factor authentication (MFA) still requires its second factor.

<img src="docs/images/forgot-password.jpg" alt="Forgot Password form with the email field and Send reset link button" width="42%"> <img src="docs/images/reset-password.jpg" alt="New password and confirmation fields on the reset form" width="42%">

The confirmation screen gives the same instructions for registered and unregistered addresses. SpendWise [removes the reset token](frontend/src/security.js) from the browser address bar when the link opens.

## Admin dashboard

### Owner MFA

Only the designated owner with a verified email can start **Set up admin MFA**. The owner confirms the SpendWise password, scans a QR code in an authenticator app, saves the one-time backup codes privately and verifies a six-digit code. Enrollment signs out other SpendWise sessions. Keep the SpendWise and AWS console authenticator entries separate.

<img src="docs/images/admin-setup.jpg" alt="First enrollment step prompting the owner for the SpendWise password" width="52%"> <img src="docs/images/admin-mfa.jpg" alt="Second factor prompt with an empty authenticator field and an option to use a backup code" width="37%">

On subsequent sign-ins, the owner enters an authenticator code or uses a one-time backup code. The [Astro endpoint](frontend/src/pages/api/directory.js) validates the session on each request. Its [authorization check](frontend/src/server/directory.js) requires a verified email, a permanent user ID matching the configured owner and active MFA enrollment. A different account with MFA still cannot open the directory.

### Registered users

The owner can review names, email addresses and verification status, refresh the list and browse 25 accounts per page. The directory is read-only and grants no additional access to student expenses. It closes after five minutes or when the tab is hidden. Responses carry a `no-store` cache policy.

<img src="docs/images/admin-directory.jpg" alt="Desktop user directory with a verified sample owner and an unverified sample student" width="68%"> <img src="docs/images/directory-mobile.jpg" alt="Mobile user directory with the same two fictional accounts" width="28%">

These checks govern access through SpendWise. AWS identities with sufficient [backend permissions](https://docs.aws.amazon.com/amplify/latest/userguide/backend-users.html) can manage users separately.

## How it works

- **Hosting** — AWS Amplify Gen 3 in Mumbai serves the React interface and Astro endpoint. GitHub `main` builds from `frontend` using `npm ci` and `npm run build`. The output directory is `.amplify`.
- **Authentication** — Amplify Auth manages verification, email and password sign-in, password recovery and MFA. The server calls the admin SDK only after the owner checks pass.
- **Expenses** — The browser uses the Amplify Data API. PostgreSQL assigns the signed-in owner and enforces row-level security. Apply the [database migrations](frontend/migrations) together in order. The final migration revokes anonymous access and enforces ownership.

See page 3 of the [project report](docs/SpendWise-AWS-Project-Report.pdf) for the architecture diagram and pages 7–10 for recovery, MFA, the directory and test results.

## Testing results

The production checks on 22 December 2026 covered Amplify deployment `g81yig09ab` at [application commit 094407e](https://github.com/priyansh26142/student-expense-tracker/commit/094407eee5e9087e92d5317554e216841a3dd7d7).

| Environment | Check | Observed result |
| --- | --- | --- |
| Local | [Automated tests](frontend/tests) and lint | All 15 tests passed. ESLint reported no issues. |
| Local | Password recovery | Mailpit captured a reset email. The new password worked. The old password and a reused link failed. MFA remained enabled. |
| Local | Owner access rule | Tests used both current account IDs with simulated MFA states. Only the owner with MFA passed. The other three combinations failed. |
| AWS preview | MFA enrollment | The unenrolled owner could start setup but could not load the directory. Enrollment revoked the earlier session. |
| AWS preview | Second factor | A password alone triggered a challenge. An invalid code failed, a valid code worked and a backup code worked once. |
| AWS preview | Directory permissions | The enrolled owner could load and refresh the list. A regular account received HTTP 403. Signed-out requests received HTTP 401. |
| AWS preview | Expenses and isolation | Adding, editing, filtering and deleting worked. Saved entries persisted across sign-ins. A second account could neither read nor change the first account’s expenses. |
| Production | Owner access | After the owner enrolled in MFA, the signed-in owner opened **Admin** and loaded the registered users table. |
| Production | Signed-out requests | The directory, admin status check and expenses API returned HTTP 401. Directory responses contained an empty object and prohibited caching. |
| Production | Website and recovery | The site and backend health check returned HTTP 200. The reset request form opened and returned to sign-in. |
| Production | Release integrity | The database branch stayed the same. Registration and expense checksums matched before and after deployment. |

The recovery email test used a local inbox. External delivery remains untested. The signed-in non-owner check ran on preview. No tester signed in as another production user. See the [earlier test runs](frontend/TESTING.md) for supporting detail.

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

[Sign-in screen](docs/images/sign-in.jpg) · [Mobile dashboard](frontend/screenshots/mobile.png)
