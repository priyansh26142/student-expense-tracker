# SpendWise | Student Expense Tracker

[Open the preview](https://preview-lzf5--spendwise-expense-tracker.amplify.app) · [Setup and demo](frontend/README.md) · [Test results](frontend/TESTING.md)

SpendWise helps students track spending in Indian rupees. Create an account, enter a purchase, and refresh the page to see the saved entry. The dashboard shows total spending, transaction count, and the category with the highest spend. You can filter the list, edit a purchase, or confirm its deletion.

![SpendWise dashboard with sample student expenses](frontend/screenshots/dashboard.png)

## How it works

- React and Vite provide the responsive interface hosted by AWS Amplify Gen 3 in Mumbai.
- Amplify Auth manages email and password sign-in. The browser uses the Amplify Data API to read and write expenses.
- PostgreSQL assigns the owner from the signed-in session. Row-level security restricts each account to its own expenses.
- The [database migrations](frontend/migrations) must run together in order. The final migration revokes anonymous access and adds the ownership policy.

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
