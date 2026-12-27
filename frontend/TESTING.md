# SpendWise preview verification

[Open the preview](https://preview-lzf5--spendwise-expense-tracker.amplify.app)

AWS Amplify Gen 3 in ap-south-1, preview deployment `0qlq3qwalc`. Testing used two temporary accounts and sample amounts. These checks used the preview database only.

| Check | Observed result |
| --- | --- |
| Build and lint | Local Vite build and ESLint passed. AWS installed dependencies and built the application. |
| Database | AWS reported four migrations applied. The backend health check and site both returned HTTP 200. |
| Authentication | Created two accounts in Chrome, signed out, confirmed that a wrong password was rejected, then signed in again. |
| Persistence | A ₹79.50 entry survived a page reload. Edited it to ₹125.25 and added a ₹20 Transport entry. Both were present after another sign-in. |
| Summaries and filtering | The total was ₹145.25. Food ranked first even though Transport was newest. Filtering by Food hid the bus ticket. |
| Access control | With the owner's test row ID, separate authenticated requests by the second user returned zero rows for select, update and delete. Anonymous requests received HTTP 401. The original row was unchanged. |
| Deletion | Cancel left both records intact. Confirming deletion removed each one. Reloading and querying the API both returned an empty list for the test owner. |
| Responsive layout | Viewed the dashboard at 1320 and 375 CSS pixels in Chrome. Checked for horizontal overflow at 375 pixels. |
| Automated checks | All six Node tests passed. Run `npm test` to repeat the local checks. |

The screenshots show the temporary test account and synthetic examples. The unit tests run without AWS credentials. For a live walkthrough follow the demo in README.md and use your own account. Browser checks were performed against the hosted preview, not against a local Docker database.

## Production release

[Open SpendWise](https://spendwise-expense-tracker.amplify.app) · Deployment `j6bw8l9a1s`

AWS reported four applied migrations and no pending migrations in production. The site and backend health checks returned HTTP 200. The deployed auth configuration requires email verification. In Chrome, both sign-in and mobile registration rendered. The production API refused an anonymous expense query with HTTP 401 and PostgreSQL code `42501`.

A browser test intercepted the registration request and simulated the response to check the return URL and inbox instructions. No production account was created. Actual verification email delivery and the authenticated expense workflow were not tested in production. The two-account tests above ran on preview.

The local suite now includes a seventh test for environment-specific email verification. All seven tests passed.

## Owner directory release

Preview deployment `n32ddjthsx` and production deployment `ltqomixket` use the Astro adapter on AWS Amplify Gen 3. The local suite now has 11 passing tests, including four for the server access check, pagination, response fields and error handling.

Two temporary verified preview users exercised the directory. Only the designated preview owner saw the Admin control and could load both accounts. The API rejected the second account with HTTP 403 and rejected signed-out requests with HTTP 401. Refresh, page reload, mobile layout and sign-out passed. Both test accounts were removed.

Production returned HTTP 200 for the website and HTTP 401 with an empty JSON object and no-store caching for the anonymous directory request. The public bundle contained neither the configured owner ID nor the owner email. Signed-in owner access was exercised in preview only.

## Preview security update

The Windows production build, ESLint and 15 Node tests passed. The preview used a prebuilt Astro deployment. The original frontend/dist setting failed to serve the server routes. The corrected Amplify build publishes frontend/.amplify.

| Environment | Observed behavior |
| --- | --- |
| AWS preview | A verified temporary owner could enroll using an authenticator. Directory requests were blocked before setup. The prior signed-in session was revoked and the enrolled owner could load and refresh the directory. |
| AWS preview | Password alone returned a challenge. An incorrect code failed, a correct code finished sign-in, and a backup code worked only once. A regular student received 403. Signed-out requests received 401 during owner testing. |
| AWS preview | Test expenses could be added, updated and deleted. Changes persisted across sign-in. A second account could neither access nor change the test row. |
| Browser | The preview login page, Forgot password form and return to sign-in rendered. Signed-in checks used the Amplify SDK and HTTP requests. |
| Local Amplify and Mailpit | A reset email reached the isolated mail catcher. The new password worked, the old password and reused link failed, and an enrolled account still required a second factor. No external mail delivery was tested. |

All account changes used synthetic identities. The preview tests did not change production or run database migrations.

## Analytics preview • 22 December 2026

AWS preview deployment `ujfnx36zn4` applied one new migration and skipped the four existing migrations. The build and ESLint passed. All 23 Node tests passed, including eight new analytics and export tests.

| Check | Result with synthetic accounts |
| --- | --- |
| Browser | Desktop and 390 px mobile views rendered the charts. Switching to November showed ₹1,430 and no December budget. |
| Categories and average | Eight December purchases totaled ₹1,800. Food led with ₹630.25. The average on 22 December was ₹81.82 over 22 days. |
| Trends | July through December totals were ₹310, ₹650, ₹1,250, ₹835, ₹1,430 and ₹1,800. December weekly totals were ₹390, ₹600, ₹810 and ₹0. The 14 December bar showed ₹180.25. |
| Budget | A ₹2,400 limit left ₹600. Changing it to ₹1,500 showed ₹300 over budget. A saved limit persisted after signing in again. Creating, editing and removing a budget succeeded. |
| CSV | Parsed the actual browser downloads. The month contained 8 rows totaling ₹1,800 and all history contained 13 rows totaling ₹6,275. The description with a comma stayed in one field. Neither file included IDs. |
| Privacy | The second account could neither read nor change the first account’s expenses or budget. It could set a different limit for the same month. Attempts to supply an owner ID failed. |
| Cleanup | Removed the synthetic expenses, budgets and both temporary preview users. |
| Final checks | Signed-out budget access returned HTTP 401. Preview returned to zero accounts, expenses and budgets. The active production deployment, database branch, registration and expense checksums were unchanged. Production had no monthly budget table. |

## Production analytics release • 22 December 2026

Deployment `vsjz81z5i4` published a clean build of `f3ca533` to the existing Amplify production branch. The deploy applied only the monthly budget migration. AWS reported five applied and zero pending. All five SQL definitions matched the database ledger by checksum. The following GitHub documentation commit used `[skip amplify]` to avoid a second build.

- A clean install, all 23 tests, ESLint and the Astro production build passed. The public site, scripts, stylesheet and health endpoint returned HTTP 200.
- The temporary verified account started with no visible purchases or budgets. A signed-in non-owner received HTTP 403 from the directory. Anonymous requests to the directory, expenses and budgets returned HTTP 401. The existing owner session still showed Admin.
- The six-month sample covered 13 synthetic purchases. December had eight entries totaling ₹1,800. Food was ₹630.25. The daily average was ₹81.82 through 22 December. The 14 December bar showed ₹180.25 and the weekly totals were ₹390, ₹600, ₹810 and ₹0.
- Expenses and the ₹2,400 budget persisted after a fresh test sign-in. The dashboard showed ₹600 left. Lowering the limit to ₹1,500 showed ₹300 over budget and 120% spent.
- The production browser downloads contained 8 monthly rows totaling ₹1,800 and 13 full-history rows totaling ₹6,275. Both contained only date, category, description and INR amount.
- Both tables had row-level security, owner checks and no anonymous access. The separate Amplify catalog and security lint reported zero findings. The optional PL/pgSQL check was unavailable. The public schema contained no PL/pgSQL functions.
- Cleanup removed the temporary account, all 13 test purchases and its budget. The original production branch, registration checksums and expense checksums matched the baseline. No budget rows remained.

## Production activity and feedback

Amplify deployment **z2e4bsvcuj** published a clean build of [de9d825](https://github.com/priyansh26142/student-expense-tracker/commit/de9d8250c91def4e253411eb058973b5ac603745) on 22 December 2026. It used the preview-tested application from 98f51b9. The deployment applied only the new migration, skipped the existing five and retained the production branch. All six SQL definitions matched the ledger. The live entry script and stylesheet matched the package and the site and backend health check returned HTTP 200.

- A clean install, all 30 Node tests, ESLint, in-memory PostgreSQL checks, SDK transport checks and the Astro build passed.
- One temporary verified production account declined tracking and submitted two ratings. Only its latest response remained. Opting in recorded a visit, reloading kept one visit for the day and opting out persisted across reloads. The aggregate query included the visit and returned 14 daily entries.
- Signed-out requests for activity and feedback returned 401. An ordinary account received 403 from both reports. Invalid ratings and a mismatched account request failed. The live auth configuration and owner setting matched the previous release. Positive owner access with MFA and synthetic retention history were tested in [preview](ACTIVITY.md), without changing the production owner.
- Both new tables had row-level security. Anonymous and authenticated client roles lacked direct table privileges and permission to execute either reporting or visit routine. These were direct database checks. Automatic Amplify SQL lint did not run because the local PostgreSQL tool was unavailable.
- The mobile layout fit at 375 px. A ₹73.25 sample expense and ₹500 budget persisted after signing out and back in. The balance was ₹426.75 and the monthly CSV contained just the sample expense.
- Cleanup removed the temporary account and only its activity, feedback, expense and budget rows. Before and after counts and checksums matched for the original registrations (ID, name, email and verification flag), full expense records and full budget records. Neither new table retained test data.

## Production activity filters

On 28 December 2026, Amplify deployment **to9xam3f65** published [e2b7914](https://github.com/priyansh26142/student-expense-tracker/commit/e2b7914749e1c0363e94d82f895ea7603f5e89ea). The migration updated the existing reporting function. It made no changes to stored records or table definitions.

- All 35 automated tests, lint, PostgreSQL tests, SDK checks and the production build passed. Mouse, touch and keyboard checks covered the four filters at desktop and mobile widths.
- Independent queries matched the live distinct-user totals for Today, Last 7 days, Last 14 days and Last 30 days, all 30 daily counts and weekly retention. Each period includes today in India Standard Time. A user who shares visits counts once per period, so several filters can show the same total.
- The production site returned HTTP 200. The live script and stylesheet matched the build. Signed-out requests for users, activity and feedback returned HTTP 401. Direct client execution of the reporting function remained disabled. The production database branch, owner, MFA and authentication settings stayed the same.
- Counts and checksums matched before and after deployment for registration IDs, names, emails and verification flags, and for complete expense, budget, activity and feedback records. All seven migration definitions matched the production ledger.
- Android Chrome and iPhone WebKit emulation passed the installation guide, sign-up screen, password recovery screen, network notice and standalone display checks. Chrome also reported no installability errors.

The signed-in owner flow with MFA was tested in [AWS preview](ACTIVITY.md). Production checks were read-only and used no personal admin session or new test accounts.
