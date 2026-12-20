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
