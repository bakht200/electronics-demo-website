# Roshan Electronics

Demo website and shop system for an electronics store that sells on cash and installments.

## Run it

Needs Node 22.13 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

For a client demo, use the faster production build: `npm run build && npm start`.

| Account | Email | Password |
| --- | --- | --- |
| Owner | owner@demo.pk | demo1234 |
| Staff | staff@demo.pk | demo1234 |

The database is created with sample data on first use, in `data/shop.db`. To start again with fresh data, stop the server, run `npm run demo:reset`, then start it again.

## How the money works

- **Installments:** the plan charge applies to the balance after the down payment. Months are rounded up to Rs 10 and the last month takes the difference.
- **Collections:** money goes to the oldest unpaid installment first, so part and advance payments both work.
- **Commission:** a percentage of the cash price after discount, fixed at the time of sale. The plan charge is not included.
- **Profit:** counted in full on the day of sale. Net profit = sales - purchase cost - commission - expenses.
- **Cancelled sales:** units return to stock and the sale leaves all reports.

## Where things are

- `src/app/(site)`: customer website
- `src/app/shop`: shop system
- `src/app/print`: invoices, receipts and commission slips
- `src/lib/actions.ts`: every change to the data, with its rules
- `src/lib/seed.ts`: sample data

## Before real use

Change the demo passwords and remove the demo box in `src/app/(auth)/login/page.tsx`. Host it on a server with a permanent disk (a VPS, for example) and back up the `data` folder. Hosts that wipe files between requests, such as Vercel, need a hosted database instead of SQLite.
