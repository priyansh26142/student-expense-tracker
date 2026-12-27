# SpendWise | Student Expense Tracker

[Open SpendWise](https://spendwise-expense-tracker.amplify.app) · [Project report (PDF)](docs/SpendWise-AWS-Project-Report.pdf) · [Setup and demo](frontend/README.md)

SpendWise helps students track spending in Indian rupees. Add a purchase, edit its amount or confirm a deletion. The dashboard shows the total, the number of purchases and the category with the highest spending. Filtering the list keeps the overall totals in view.

**Try the live app.** Choose **Create account**, verify your email using the link in your inbox and sign in. Add two purchases in different categories, refresh the page and check the total. Each account has its own expense history.

**Install SpendWise on your phone.** Open the [live site](https://spendwise-expense-tracker.amplify.app) directly in your browser. In Android Chrome, tap **Install SpendWise**. In iPhone Safari, tap **Share → Add to Home Screen**. Keep using your existing account. An internet connection is required to sign in, load records and save changes. See the [installation guide and test results](frontend/PWA.md).

![SpendWise dashboard showing a sample bus ticket and lunch totaling ₹145.25](docs/images/dashboard.jpg)

The example above shows the owner’s view. Students see the same expense tools without the **Admin** button. The screenshots use sample data.

## Spending analytics

Sign in and select **Analytics** beside **Overview**. Choose a month, then select a category or a bar to inspect its share or exact amount.

![SpendWise analytics showing ₹1,800 in spending, a ₹2,400 monthly budget, category shares and a six-month spending chart](docs/images/analytics.jpg)

| Feature | What it shows |
| --- | --- |
| Category chart | The amount and percentage spent in each category for the selected month. |
| Monthly trends | Six consecutive calendar months ending with the selected month, including months with zero spending. |
| Daily and weekly views | Spending by calendar day or Monday–Sunday week, limited to the selected month. |
| Daily average | Monthly spending divided by elapsed calendar days, including days without purchases. |
| Budget vs. actual | A private monthly limit, percentage used and the amount left or over budget. |
| CSV export | Download this month or the full history with date, category, description and amount in INR. |

The desktop screenshot uses a temporary production test account. [View the weekly mobile layout](docs/images/analytics-mobile.jpg) captured in preview. Both examples use synthetic purchases.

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

### Activity and feedback

Open **Admin → Activity** and choose **Today**, **Last 7 days**, **Last 14 days** or **Last 30 days**. The selected card turns green. Each participating account counts once per period, including today in India time. Today shows a count. The longer ranges show daily bars. Select a bar for its date and count. On phones, swipe across the 30-day chart to see earlier days.

The dashboard opens at 14 days. Refresh and switching admin tabs keep your selection until you close the dialog. Weekly retention always compares two complete seven-day periods ending yesterday. The rate stays blank until there is enough history and at least one eligible account. Activity and Feedback require the same verified owner and MFA checks as the directory.

![Activity dashboard in AWS preview with Last 30 days selected and two temporary accounts](docs/images/admin-activity-ranges.png)

Students can choose **Give feedback or change activity sharing** below the dashboard. Sharing starts off and applies to the signed-in account on this browser. Feedback works with sharing off. A new rating and optional comment replace the previous response. The admin list omits names and emails. Avoid including private details in comments.

<img src="docs/images/admin-feedback-preview.png" alt="Feedback from a temporary preview user" width="45%">

The screenshots use synthetic AWS preview data. See [how visits and retention work](frontend/ACTIVITY.md) and [production checks](frontend/TESTING.md#production-activity-and-feedback).

### Registered users

The owner can review names, email addresses and verification status, refresh the list and browse 25 accounts per page. The directory is read-only and grants no additional access to student expenses. It closes after five minutes or when the tab is hidden. Responses carry a `no-store` cache policy.

<img src="docs/images/admin-directory.jpg" alt="Desktop user directory with a verified sample owner and an unverified sample student" width="68%"> <img src="docs/images/directory-mobile.jpg" alt="Mobile user directory with the same two fictional accounts" width="28%">

These checks govern access through SpendWise. AWS identities with sufficient [backend permissions](https://docs.aws.amazon.com/amplify/latest/userguide/backend-users.html) can manage users separately.

## How it works

- **Hosting** — AWS Amplify Gen 3 in Mumbai serves the React interface and Astro endpoint. GitHub `main` builds from `frontend` using `npm ci` and `npm run build`. The output directory is `.amplify`.
- **Authentication** — Amplify Auth manages verification, email and password sign-in, password recovery and MFA. The server calls the admin SDK only after the owner checks pass.
- **Expenses and budgets** — The browser uses the Amplify Data API. PostgreSQL assigns the signed-in owner and enforces row-level security. Apply the [database migrations](frontend/migrations) in order. The fourth migration protects expenses and the fifth adds private monthly budgets. Analytics run in the browser using the signed-in account’s expenses.

The [18-page project report](docs/SpendWise-AWS-Project-Report.pdf) covers the architecture on page 3, recovery and admin access on pages 7–9, spending analytics on pages 10–11, activity and feedback on pages 12–14 and test results on pages 15–17. The slides predate the analytics release.

## Testing results

The [admin activity filters](frontend/TESTING.md#production-activity-filters) passed 35 automated tests. All four production totals and all 30 daily counts matched independent database queries. The release preserved the existing accounts, expenses, budgets, activity and feedback.

The [activity and feedback release](frontend/TESTING.md#production-activity-and-feedback) passed 30 automated tests. The live browser check covered consent, feedback replacement, access restrictions and expense and budget persistence after signing in again.

The analytics release on 22 December 2026 used [application commit f3ca533](https://github.com/priyansh26142/student-expense-tracker/commit/f3ca53311b702475f18d15c270396df2511e02ba) and production deployment `vsjz81z5i4`. The table includes the earlier account security checks.

| Environment | Check | Observed result |
| --- | --- | --- |
| Local | [Automated tests](frontend/tests) and lint | All 23 tests passed. ESLint reported no issues. |
| Production | Analytics and budgets | The sample month totaled ₹1,800 over 22 calendar days. The daily average was ₹81.82. A ₹2,400 budget left ₹600 and a ₹1,500 budget showed a ₹300 overage. |
| Production | CSV downloads | The monthly file held 8 purchases totaling ₹1,800. The full export held 13 purchases totaling ₹6,275. |
| Production | Account isolation | The temporary account saw no existing expenses or budgets, and Admin denied its request. Signed-out requests to both tables returned HTTP 401. |
| AWS preview | Budget isolation | Two accounts set independent limits for the same month. Neither the first account’s expenses nor its budget could be modified by the second. |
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
