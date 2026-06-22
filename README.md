# Local Service Admin Panel

This Vite app is a React admin dashboard for a local service marketplace. It replaces the old healthcare-themed prototype with a service-platform UI built around the schema you provided.

## Tech Stack

- React 18
- Vite 5
- Plain CSS

## Data Model Mapping

- `profiles` -> users and service providers
- `categories` -> service categories
- `tasks` -> bookings / service requests
- `task_offers` -> provider offers and booking negotiation
- `reviews` -> ratings and moderation
- `wallet_transactions` -> payments, revenue, and refunds
- `notifications` -> admin and platform notifications
- `user_documents` -> provider verification documents
- `wallets` -> earnings and balances

## Project Structure

src/
├── components/
│   ├── AdminShell.jsx
│   ├── ChartCards.jsx
│   ├── Icon.jsx
│   └── PageCommon.jsx
├── data/
│   └── mockData.js
├── pages/
│   ├── DashboardPage.jsx
│   ├── UsersPage.jsx
│   ├── ProvidersPage.jsx
│   ├── CategoriesPage.jsx
│   ├── BookingsPage.jsx
│   ├── PaymentsPage.jsx
│   ├── ReviewsPage.jsx
│   ├── NotificationsPage.jsx
│   └── ReportsPage.jsx
├── styles/
│   └── global.css
├── App.jsx
└── index.jsx

## Run

From the `admin` folder:

1. `npm install`
2. `npm run dev`

## Notes

- The current implementation is UI-first and uses mocked data that matches the ERD shape.
- The backend integration layer should be wired to your real API endpoints using the same entity names above.
- The layout is responsive and keeps the sidebar / topbar / card / table patterns inspired by your screenshot.
