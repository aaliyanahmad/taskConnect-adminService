# TaskConnect Admin Service — Complete Project Documentation

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack](#2-tech-stack)
3. [Project Structure](#3-project-structure)
4. [Application Architecture](#4-application-architecture)
5. [Authentication & Authorization Flow](#5-authentication--authorization-flow)
6. [State Management](#6-state-management)
7. [Data Fetching & Mutation Patterns](#7-data-fetching--mutation-patterns)
8. [Routing & Navigation](#8-routing--navigation)
9. [Layout & Shell](#9-layout--shell)
10. [Feature Modules (Detailed)](#10-feature-modules-detailed)
    - [Dashboard](#101-dashboard)
    - [Users](#102-users)
    - [Tasks](#103-tasks)
    - [Offers](#104-offers)
    - [Finance (Payments)](#105-finance-payments)
    - [Verification (KYC)](#106-verification-kyc)
    - [Reviews & Ratings](#107-reviews--ratings)
    - [Messaging Oversight](#108-messaging-oversight)
    - [Notifications](#109-notifications)
    - [Promotions](#1010-promotions)
    - [Referrals](#1011-referrals)
    - [Support](#1012-support)
    - [Reports & Analytics](#1013-reports--analytics)
    - [Audit Log](#1014-audit-log)
    - [Settings](#1015-settings)
    - [Withdrawals](#1016-withdrawals)
    - [Categories](#1017-categories)
11. [Reusable Components](#11-reusable-components)
12. [Custom Hooks](#12-custom-hooks)
13. [Utility Libraries](#13-utility-libraries)
14. [Type System & Constants](#14-type-system--constants)
15. [Supabase Integration](#15-supabase-integration)
16. [Edge Functions Used](#16-edge-functions-used)
17. [Realtime Features](#17-realtime-features)
18. [Supabase RPC Functions Reference](#18-supabase-rpc-functions-reference)
19. [Environment Setup](#19-environment-setup)
20. [Flow Diagrams](#20-flow-diagrams)

---

## 1. Project Overview

**TaskConnect Admin Service** is a full-featured admin panel for the TaskConnect platform — a task marketplace where **clients** post tasks and **taskers** bid on and complete them. The admin panel gives administrators full visibility and control over:

- User management (profiles, suspensions, bans)
- KYC/Identity verification workflows
- Task lifecycle management
- Financial operations (wallets, transactions, withdrawals, escrow)
- Content moderation (reviews, messages)
- Notifications & promotions
- Comprehensive analytics & reporting
- Audit logging for accountability
- App configuration & FAQ management

The currency used throughout is **PKR (Pakistani Rupee)**.

---

## 2. Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | React 18 | UI rendering |
| **Language** | TypeScript 5.7 | Type safety |
| **Build Tool** | Vite 5.4 | Dev server & bundling |
| **Routing** | React Router DOM 6.28 | Client-side routing |
| **Styling** | Tailwind CSS 3.4 + `tailwindcss-animate` | Utility-first CSS |
| **UI Components** | Radix UI primitives | Accessible headless components |
| **State Management** | Zustand 5.0 | Global UI state |
| **Server State** | TanStack React Query 5.62 | Data fetching, caching, mutations |
| **Data Tables** | TanStack React Table 8.20 | Headless table logic |
| **Backend** | Supabase (Auth, Database, Storage, Edge Functions, Realtime) | Full backend-as-a-service |
| **Forms** | React Hook Form 7.54 + Zod 3.24 | Form handling & validation |
| **Charts** | Recharts 2.15 | Dashboard & report visualizations |
| **Maps** | Leaflet 1.9 + React Leaflet 4.2 | Live task map |
| **Toasts** | Sonner 1.7 | Toast notifications |
| **Icons** | Lucide React 0.468 | Icon library |
| **Date Utilities** | date-fns 4.1 | Date formatting & manipulation |
| **CSS Utilities** | clsx + tailwind-merge | Conditional class merging |

---

## 3. Project Structure

```
taskConnect-adminService/
├── public/
│   └── favicon.png
├── src/
│   ├── main.tsx                    # Entry point, renders App, initializes theme
│   ├── App.tsx                     # Root component — providers + all routes
│   ├── index.css                   # Tailwind imports + global CSS
│   ├── vite-env.d.ts               # Vite type declarations
│   │
│   ├── app/                        # Shell / layout components
│   │   ├── Layout.tsx              # Main layout: Sidebar + Topbar + Outlet
│   │   ├── Sidebar.tsx             # Desktop sidebar navigation
│   │   ├── MobileSidebar.tsx       # Mobile drawer sidebar
│   │   ├── Topbar.tsx              # Top header bar with search, theme, user menu
│   │   ├── Breadcrumbs.tsx         # Auto-generated breadcrumbs
│   │   ├── ForbiddenPage.tsx       # 403 error page
│   │   └── NotFoundPage.tsx        # 404 catch-all page
│   │
│   ├── components/                 # Shared reusable components
│   │   ├── ui/                     # Radix-based UI primitives (shadcn/ui)
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── label.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── separator.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── avatar.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── tooltip.tsx
│   │   │   ├── table.tsx
│   │   │   ├── sheet.tsx
│   │   │   └── tabs.tsx
│   │   ├── PageHeader.tsx          # Page title + description + action slot
│   │   ├── DataTable.tsx           # Generic data table with sort, filter, pagination
│   │   ├── StatCard.tsx            # KPI stat card with trend delta
│   │   ├── StatusBadge.tsx         # Color-coded status badge
│   │   ├── StorageImage.tsx        # Image from Supabase Storage with signed URL
│   │   ├── ConfirmDialog.tsx       # Confirmation dialog with optional type-to-confirm
│   │   ├── DateRangePicker.tsx     # Preset-based date range picker
│   │   ├── EmptyState.tsx          # Empty data placeholder
│   │   ├── ErrorState.tsx          # Error display with retry
│   │   ├── LoadingSkeleton.tsx     # Loading placeholder
│   │   └── PlaceholderPage.tsx     # Coming-soon placeholder
│   │
│   ├── features/                   # Feature-based modules
│   │   ├── auth/                   # Authentication
│   │   ├── dashboard/              # Dashboard & KPIs
│   │   ├── users/                  # User management
│   │   ├── tasks/                  # Task management
│   │   ├── offers/                 # Offers & bidding
│   │   ├── verification/           # KYC verification queue
│   │   ├── payments/               # Wallets, transactions, payment methods
│   │   ├── withdrawals/            # Withdrawal requests
│   │   ├── reviews/                # Reviews & ratings moderation
│   │   ├── messaging-oversight/    # Conversation monitoring
│   │   ├── notifications/          # Notification log & broadcast
│   │   ├── promotions/             # Promotional banners
│   │   ├── referrals/              # Referral program (placeholder)
│   │   ├── support/                # Support tickets (placeholder)
│   │   ├── reports/                # Reports & analytics
│   │   ├── audit-log/              # Admin audit log
│   │   ├── settings/               # App config, FAQs, admin team
│   │   └── categories/             # Task category management
│   │
│   ├── hooks/                      # Shared custom hooks
│   │   ├── useAuditedMutation.ts   # Auto-audit-logging mutation wrapper
│   │   ├── useRealtimeChannel.ts   # Supabase Realtime subscription
│   │   ├── useSessionTimeout.ts    # 30-min inactivity auto-logout
│   │   ├── useSignedUrl.ts         # Supabase signed URL resolution
│   │   └── useQueueKeyboard.ts     # Keyboard navigation for queue pages
│   │
│   ├── lib/                        # Core utilities
│   │   ├── supabase.ts             # Supabase client + edge function invoker
│   │   ├── queryClient.ts          # React Query client config
│   │   ├── storage.ts              # Supabase storage signed URL helpers
│   │   └── utils.ts                # cn(), formatCurrency(), getInitials()
│   │
│   ├── stores/                     # Zustand stores
│   │   └── uiStore.ts              # Theme, sidebar collapse, mobile sidebar
│   │
│   ├── types/                      # Global TypeScript types
│   │   └── admin.ts                # AdminRole, AdminUser, AuditLogEntry
│   │
│   └── constants/                  # App-wide constants
│       ├── navigation.ts           # Sidebar nav tree definition
│       └── enums.ts                # Status enums + color map
│
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.ts
├── postcss.config.js
└── .env                            # VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
```

---

## 4. Application Architecture

```
┌──────────────────────────────────────────────────────────┐
│                        main.tsx                          │
│  • Initializes theme (from localStorage/system pref)     │
│  • Renders <App /> inside <StrictMode>                   │
└──────────────────────┬───────────────────────────────────┘
                       │
┌──────────────────────▼───────────────────────────────────┐
│                        App.tsx                           │
│  Provider wrapping order:                                │
│  QueryClientProvider → TooltipProvider → AuthProvider    │
│    → BrowserRouter → Routes                             │
│                                                         │
│  Also renders: <Toaster> for toast notifications         │
└──────────────────────┬───────────────────────────────────┘
                       │
          ┌────────────┴────────────┐
          │                         │
    Public Routes            Protected Routes
    • /login                 • ProtectedRoute wrapper
    • /403                     → checks session + admin
                               → Layout wrapper
                                 → Sidebar + Topbar + <Outlet>
                                   → Feature pages
```

### Data Flow Pattern

```
User Action
    │
    ▼
React Component (page/form)
    │
    ├──[read]──→ useQuery(queryKey, queryFn) ──→ supabase.rpc("function_name", params)
    │               │                                        │
    │               ▼                                        ▼
    │           React Query Cache                     Supabase PostgreSQL
    │                                                  (RPC functions)
    │
    └──[write]─→ useAuditedMutation(mutationFn, auditMeta)
                    │
                    ├──→ Execute mutation (supabase.rpc or invokeEdgeFunction)
                    ├──→ Write audit log entry to admin_audit_log table
                    ├──→ Invalidate related query keys
                    └──→ Show toast notification (success/error)
```

---

## 5. Authentication & Authorization Flow

### 5.1 Auth Components

**File: `src/features/auth/AuthContext.tsx`**

Provides authentication state and actions to the entire app via React Context.

```typescript
interface AuthContextValue {
  session: Session | null;        // Supabase auth session
  admin: AdminUser | null;        // Admin user record from admin_users table
  loading: boolean;               // Initial auth check in progress
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}
```

**Sign-in Flow:**
1. User enters email/password on `LoginPage`
2. `signIn()` calls `supabase.auth.signInWithPassword()`
3. If Supabase auth succeeds → fetch the `admin_users` record by `auth_user_id`
4. If no active admin record found → sign out + throw "not authorized"
5. If admin found → update `last_login_at` timestamp → set state
6. Redirect to dashboard

**Session Persistence:**
- On mount, `AuthProvider` calls `supabase.auth.getSession()` to restore existing session
- Listens to `onAuthStateChange` for session refresh/expiry
- Auto-fetches the `admin_users` record on every session change

**File: `src/features/auth/LoginPage.tsx`**
- Form validated with Zod schema: email (valid email) + password (min 6 chars)
- React Hook Form for form state management
- Shows theme toggle (light/dark/system) in top-right corner
- Redirects to `/` if already authenticated

### 5.2 Route Protection

**File: `src/features/auth/ProtectedRoute.tsx`**

```
                     ┌─────────────┐
                     │ loading?    │──yes──→ Show spinner
                     └──────┬──────┘
                            │ no
                     ┌──────▼──────┐
                     │ session?    │──no───→ Redirect to /login
                     └──────┬──────┘
                            │ yes
                     ┌──────▼──────┐
                     │ admin?      │──no───→ Show "Access Denied"
                     └──────┬──────┘
                            │ yes
                     ┌──────▼──────┐
                     │ <Outlet />  │ ← Render child routes
                     └─────────────┘
```

**File: `src/features/auth/RoleGuard.tsx`**

Wraps groups of routes that require specific admin roles. Takes an `allowed` array of `AdminRole` values. If current admin's role is not in the array → redirect to `/403`.

### 5.3 Admin Roles

```typescript
type AdminRole = "super_admin" | "admin" | "support_agent" | "finance" | "viewer";
```

| Role | Access |
|------|--------|
| `super_admin` | Everything, including admin team management |
| `admin` | All features except admin team management |
| `finance` | Finance section (wallets, transactions, withdrawals, payment methods) |
| `support_agent` | General access (no finance, no settings, no audit log) |
| `viewer` | Read-only general access |

### 5.4 Session Timeout

**File: `src/hooks/useSessionTimeout.ts`**

- Automatically signs out after **30 minutes of inactivity**
- Monitors: `mousedown`, `keydown`, `scroll`, `touchstart`
- On timeout: shows warning toast + calls `supabase.auth.signOut()`
- Active in the `Layout` component for all authenticated pages

---

## 6. State Management

### 6.1 Zustand UI Store (`src/stores/uiStore.ts`)

Global UI state managed with Zustand:

```typescript
interface UIState {
  sidebarCollapsed: boolean;       // Desktop sidebar collapsed state
  mobileSidebarOpen: boolean;      // Mobile sidebar open/closed
  theme: "light" | "dark" | "system";
  toggleSidebar(): void;
  setMobileSidebarOpen(open: boolean): void;
  setTheme(theme: Theme): void;
  initTheme(): void;               // Called once at app boot
}
```

**Theme Logic:**
- Stored in `localStorage` under key `tc-theme`
- `initTheme()` is called in `main.tsx` before React renders
- Applies/removes `dark` class on `<html>` element
- Listens to `prefers-color-scheme` media query for `"system"` mode

### 6.2 React Query (Server State)

All server state is managed through TanStack React Query. Configuration in `src/lib/queryClient.ts`:

```typescript
{
  queries: {
    staleTime: 30_000,        // Data is fresh for 30 seconds
    retry: 1,                  // Retry failed queries once
    refetchOnWindowFocus: false // Don't refetch on tab focus
  },
  mutations: {
    retry: 0                   // Never retry failed mutations
  }
}
```

### 6.3 React Context

Only used for authentication state (`AuthContext`). All other state is either:
- **Server state** → React Query
- **UI state** → Zustand
- **Component-local state** → `useState`

---

## 7. Data Fetching & Mutation Patterns

### 7.1 Queries

All data fetching follows a consistent pattern using **Supabase RPC functions**:

```typescript
export function useFeatureData(filters: Filters) {
  return useQuery({
    queryKey: ["query-key", filters],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("rpc_function_name", {
        p_param1: filters.param1 || null,
        p_limit: filters.pageSize,
        p_offset: filters.page * filters.pageSize,
      });
      if (error) throw error;
      return (data as RowType[]) ?? [];
    },
    placeholderData: (prev) => prev, // Keep previous data while loading
  });
}
```

Key patterns:
- **All data comes from Supabase PostgreSQL RPC functions** (not direct table queries)
- Null-coalescing for optional filter parameters (`filters.value || null`)
- Server-side pagination via `p_limit` and `p_offset`
- `total_count` field included in each row for pagination metadata
- `placeholderData: (prev) => prev` keeps old data visible during refetch

### 7.2 Mutations with Audit Logging

**File: `src/hooks/useAuditedMutation.ts`**

Every admin write operation is wrapped in `useAuditedMutation` which:
1. Executes the actual mutation
2. Automatically logs to `admin_audit_log` table
3. Invalidates relevant query keys
4. Shows success/error toasts

```typescript
function useAuditedMutation<TData, TError, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  auditMeta: AuditMeta | ((variables: TVariables) => AuditMeta),
  options?: UseMutationOptions
)
```

**AuditMeta structure:**
```typescript
interface AuditMeta {
  action: string;          // e.g., "approve_kyc", "suspend_user"
  targetTable: string;     // e.g., "users", "kyc_documents"
  targetId?: string;       // ID of the affected record
  beforeData?: unknown;    // Snapshot before change
  notes?: string;          // Human-readable notes
}
```

The audit meta can be a static object or a function that receives the mutation variables (for dynamic values like target IDs).

### 7.3 Edge Function Calls

For operations requiring elevated privileges (bypassing RLS), the app calls Supabase Edge Functions:

```typescript
async function invokeEdgeFunction<T>(name: string, body: Record<string, unknown>): Promise<T>
```

- Handles `FunctionsHttpError` with JSON error parsing
- Used for: KYC approval/rejection, user suspension, wallet adjustments, withdrawal processing, notifications

---

## 8. Routing & Navigation

### 8.1 Route Map

| Path | Component | Guard | Description |
|------|-----------|-------|-------------|
| `/login` | `LoginPage` | Public | Login form |
| `/403` | `ForbiddenPage` | Public | Forbidden error page |
| `/` | `DashboardPage` | Auth | Main dashboard |
| `/users` | `AllUsersPage` | Auth | All users list |
| `/users/verification` | `VerificationQueuePage` | Auth | KYC verification queue |
| `/users/reports` | `UserReportsPage` | Auth | Blocked users & task reports |
| `/users/:id` | `UserDetailPage` | Auth | User profile detail |
| `/tasks` | `AllTasksPage` | Auth | All tasks list |
| `/tasks/map` | `LiveMapPage` | Auth | Live task map (Leaflet) |
| `/tasks/categories` | `CategoriesPage` | Auth | Task category management |
| `/tasks/:id` | `TaskDetailPage` | Auth | Task detail view |
| `/offers` | `OffersPage` | Auth | Offers & bidding overview |
| `/finance/wallets` | `WalletsPage` | Auth + Role(super_admin, admin, finance) | User wallets |
| `/finance/transactions` | `TransactionsPage` | Auth + Role(super_admin, admin, finance) | Transaction ledger |
| `/finance/withdrawals` | `WithdrawalsPage` | Auth + Role(super_admin, admin, finance) | Withdrawal requests |
| `/finance/payment-methods` | `PaymentMethodsPage` | Auth + Role(super_admin, admin, finance) | Payment methods |
| `/reviews` | `ReviewsPage` | Auth | Reviews & ratings |
| `/messaging` | `MessagingPage` | Auth | Messaging oversight |
| `/notifications` | `NotificationsPage` | Auth | Notifications log & broadcast |
| `/promotions` | `PromotionsPage` | Auth | Promotions management |
| `/referrals` | `ReferralsPage` | Auth | Referral program (placeholder) |
| `/support` | `SupportPage` | Auth | Support tickets (placeholder) |
| `/reports` | `ReportsPage` | Auth | Reports & analytics |
| `/audit-log` | `AuditLogPage` | Auth + Role(super_admin, admin) | Audit log viewer |
| `/settings/config` | `AppConfigPage` | Auth + Role(super_admin, admin) | App configuration |
| `/settings/faqs` | `FAQsPage` | Auth | FAQ management |
| `/settings/team` | `AdminTeamPage` | Auth + Role(super_admin) | Admin team management |
| `*` | `NotFoundPage` | Auth | 404 catch-all |

### 8.2 Navigation Structure

Defined in `src/constants/navigation.ts` as a `NavGroup[]`:

```
Overview
  └── Dashboard (/)

Users
  ├── All Users (/users)
  ├── Verification Queue (/users/verification)
  └── Blocked / Reports (/users/reports)

Tasks
  ├── All Tasks (/tasks)
  ├── Live Map (/tasks/map)
  └── Categories (/tasks/categories)

Offers
  └── Offers & Bidding (/offers)

Finance [super_admin, admin, finance]
  ├── Wallets (/finance/wallets)
  ├── Transactions (/finance/transactions)
  ├── Withdrawals (/finance/withdrawals)
  └── Payment Methods (/finance/payment-methods)

Engagement
  ├── Reviews & Ratings (/reviews)
  ├── Messaging Oversight (/messaging)
  ├── Notifications (/notifications)
  ├── Promotions (/promotions)
  └── Referrals (/referrals)

Support
  └── Support Tickets (/support)

Intelligence
  ├── Reports & Analytics (/reports)
  └── Audit Log (/audit-log) [super_admin, admin]

Settings
  ├── App Config (/settings/config) [super_admin, admin]
  ├── FAQs (/settings/faqs)
  └── Admin Team (/settings/team) [super_admin]
```

Items with role arrays are only visible to those roles in the sidebar.

---

## 9. Layout & Shell

### 9.1 Layout (`src/app/Layout.tsx`)

The main authenticated layout wraps all feature pages:

```
┌────────────────────────────────────────────────────────────┐
│ ┌──────────┐ ┌──────────────────────────────────────────┐ │
│ │          │ │ Topbar (search, theme, bell, user menu)  │ │
│ │          │ ├──────────────────────────────────────────┤ │
│ │ Sidebar  │ │ Breadcrumbs                              │ │
│ │ (nav)    │ ├──────────────────────────────────────────┤ │
│ │          │ │                                          │ │
│ │          │ │         <Outlet /> (feature page)        │ │
│ │          │ │                                          │ │
│ │          │ │                                          │ │
│ └──────────┘ └──────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
```

- Activates `useSessionTimeout()` for 30-min inactivity logout
- Sidebar width: 256px expanded, 64px collapsed
- Responsive: sidebar hidden on mobile, replaced by `MobileSidebar` (sheet/drawer)

### 9.2 Sidebar (`src/app/Sidebar.tsx`)

- Renders navigation groups from `constants/navigation.ts`
- Filters items by admin role using `canAccess()`
- Active state: highlights item if `location.pathname.startsWith(item.path)`
- Collapsed mode: shows icons only with tooltips on hover
- Footer: sign-out button

### 9.3 Topbar (`src/app/Topbar.tsx`)

- **Mobile menu button**: Opens `MobileSidebar`
- **Search bar**: Focused with `/` keyboard shortcut, dismissed with `Escape`
- **Theme toggle**: Dropdown with Light/Dark/System options
- **Bell icon**: Notification indicator (visual only)
- **User menu**: Shows admin name, email, role badge, sign-out option
- Avatar shows initials via `getInitials(admin.full_name)`

### 9.4 Breadcrumbs (`src/app/Breadcrumbs.tsx`)

Auto-generates breadcrumbs from the current URL path.

---

## 10. Feature Modules (Detailed)

---

### 10.1 Dashboard

**Files:** `src/features/dashboard/`

| File | Purpose |
|------|---------|
| `DashboardPage.tsx` | Main dashboard page, renders all dashboard components |
| `useDashboardData.ts` | All dashboard data hooks |
| `KpiCards.tsx` | Top-level KPI stat cards |
| `TaskVolumeChart.tsx` | Area chart: tasks created/completed/cancelled over time |
| `UserGrowthChart.tsx` | Line chart: cumulative users + new clients/taskers |
| `GmvTrendChart.tsx` | Bar chart: daily GMV (Gross Merchandise Value) |
| `TaskFunnelChart.tsx` | Task status distribution |
| `TopCategoriesChart.tsx` | Horizontal bar chart: most popular categories |
| `CityDistribution.tsx` | Bar chart: tasks by city |
| `ActivityFeed.tsx` | Real-time feed of recent platform events |
| `QuickActions.tsx` | Quick links to common admin actions |

**Data Hooks:**

| Hook | RPC Function | Returns |
|------|-------------|---------|
| `useDashboardStats(dateRange)` | `get_admin_dashboard_stats` | `DashboardStats` — total users, new users, tasks by status, GMV, escrow, withdrawals, tickets |
| `useTaskVolumeSeries(dateRange)` | `get_task_volume_series` | `TaskVolumePoint[]` — day, created, completed, cancelled, gmv |
| `useUserGrowthSeries(dateRange)` | `get_user_growth_series` | `UserGrowthPoint[]` — day, cumulative_total, new_clients, new_taskers |
| `useTopCategories()` | `get_top_categories` | `CategoryStat[]` — category_name, task_count |
| `useCityDistribution()` | `get_city_distribution` | `CityStat[]` — city_name, task_count |
| `useActivityFeed()` | `get_recent_admin_activity` | `ActivityEvent[]` — auto-refreshes every 30s |

**Helper Function:**
```typescript
calcDelta(current: number, previous: number): number | undefined
```
Calculates percentage change between two periods for KPI trend arrows.

---

### 10.2 Users

**Files:** `src/features/users/`

| File | Purpose |
|------|---------|
| `AllUsersPage.tsx` | Paginated user list with filters |
| `UserDetailPage.tsx` | Full user profile with tabbed detail view |
| `UserReportsPage.tsx` | Blocked users + task reports management |
| `useUsers.ts` | User data hooks + mutations |
| `useReports.ts` | Blocked users + task reports hooks |
| `tabs/OverviewTab.tsx` | User overview: profile, wallet, KYC info |
| `tabs/UserTasksTab.tsx` | User's task history (posted/done) |
| `tabs/UserOffersTab.tsx` | User's offer history |
| `tabs/UserWalletTab.tsx` | User's wallet & transaction history |
| `tabs/UserKycTab.tsx` | KYC document viewer with approve/reject |

**Types:**

```typescript
interface UserRow {
  id, email, full_name, phone, role, profile_image, v_status,
  account_status, avg_rating, total_reviews, total_tasks_posted,
  total_tasks_done, city, is_online, created_at, total_count
}

interface UserDetail extends UserRow {
  bio, suspended_reason, suspended_at, address, state,
  last_seen_at, referral_code, referred_by,
  wallet: { id, balance, total_earned, total_spent, total_withdrawn, is_frozen },
  kyc: { id, full_name_cnic, cnic_number, issue_date, expiry_date,
         cnic_front_url, cnic_back_url, face_selfie_url, rejection_reason, submitted_at },
  referrer_name, referrals_made
}
```

**Query Hooks:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useUsersList(filters)` | `get_admin_users_list` | Paginated user list with search, role, v_status, account_status filters |
| `useUserDetail(userId)` | `get_admin_user_detail` | Full user detail with wallet, KYC, referral info |
| `useUserTasks(userId)` | `get_admin_user_tasks` | User's task history |
| `useUserOffers(userId)` | `get_admin_user_offers` | User's offer history |
| `useUserTransactions(userId)` | `get_admin_user_transactions` | User's wallet transactions |
| `useUserReviews(userId)` | `get_admin_user_reviews` | Reviews given/received by user |

**Mutation Hooks:**

| Hook | Target | Actions |
|------|--------|---------|
| `useSuspendUser()` | Edge Function: `admin-suspend-user` | Suspend, ban, or reactivate a user |
| `useToggleReviewFlag()` | RPC: `admin_toggle_review_flag` | Flag/unflag a user review |

**User Filters:**
```typescript
interface UsersFilters {
  search: string;           // Search by name/email
  role: string;             // Filter by user role (client/tasker)
  v_status: string;         // Verification status filter
  account_status: string;   // active/suspended/banned
  page: number;
  pageSize: number;
}
```

**Reports:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useBlockedUsers(search)` | `get_blocked_users_list` | List of blocked user pairs |
| `useTaskReports(status, search)` | `get_task_reports_list` | Task reports (flagged tasks) |
| `useUpdateTaskReport()` | `admin_update_task_report` | Mark report as reviewed/dismissed |

---

### 10.3 Tasks

**Files:** `src/features/tasks/`

| File | Purpose |
|------|---------|
| `AllTasksPage.tsx` | Paginated task list with extensive filters |
| `TaskDetailPage.tsx` | Full task detail with media, offers, reports |
| `LiveMapPage.tsx` | Map page wrapper |
| `LiveMapContent.tsx` | Leaflet map showing task locations |
| `useTasks.ts` | Task data hooks + mutations |

**Types:**

```typescript
interface TaskRow {
  id, title, description, status, urgency,
  budget_amount, final_amount, escrow_amount,
  payment_status, city, visibility, is_active,
  offer_count, view_count, created_at,
  client_id, client_name, assigned_tasker_id, tasker_name,
  category_id, category_name, category_icon, total_count
}

interface TaskDetail extends TaskRow {
  currency, address, latitude, longitude,
  is_flexible_schedule, scheduled_at, estimated_duration,
  requires_tools, tools_needed, other_category,
  expires_at, started_at, completed_at, cancelled_at, cancellation_reason,
  updated_at,
  client: { id, full_name, profile_image, avg_rating, role },
  tasker: { id, full_name, profile_image, avg_rating, role } | null,
  media: { id, url, media_type, sort_order }[],
  offers: TaskOffer[],
  reports: TaskReport[],
  conversation_id: string | null
}

interface MapTask {
  id, title, status, category_name, category_color,
  latitude, longitude, budget_amount, city
}
```

**Query Hooks:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useTasksList(filters)` | `get_admin_tasks_list` | Paginated tasks with 9 filter dimensions |
| `useTaskDetail(taskId)` | `get_admin_task_detail` | Full task detail with nested relations |
| `useMapTasks()` | `get_admin_map_tasks` | All tasks with coordinates for map |
| `useCategories()` | `get_admin_categories` | Category list with task counts |

**Task Filters:**
```typescript
interface TaskFilters {
  search, status, urgency, category_id,
  payment_status, city, is_active, visibility,
  page, pageSize
}
```

**Mutation Hooks:**

| Hook | Target | Purpose |
|------|--------|---------|
| `useUpsertCategory()` | RPC: `admin_upsert_category` | Create/update task categories |
| `useForceCancelTask()` | RPC: `admin_force_cancel_task` | Admin force-cancel a task |

**Task Status Lifecycle:**
```
open → assigned → in_progress → completed
  │        │          │
  └────────┴──────────┴──→ cancelled
                      └──→ disputed
```

---

### 10.4 Offers

**Files:** `src/features/offers/`

| File | Purpose |
|------|---------|
| `OffersPage.tsx` | Offers list with stats overview |
| `useOffers.ts` | Offer data hooks |

**Types:**
```typescript
interface OfferRow {
  id, task_id, task_title, task_budget,
  tasker_id, tasker_name, tasker_image,
  offer_amount, status, message,
  created_at, responded_at, expires_at, total_count
}

interface OfferStats {
  total_offers, pending_offers, accepted_offers,
  rejected_offers, expiring_soon, avg_offer_amount,
  avg_budget_ratio, acceptance_rate
}
```

**Query Hooks:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useOffersList(filters)` | `get_admin_offers_list` | Paginated offers with search & status filter |
| `useOfferStats()` | `get_admin_offer_stats` | Aggregate offer statistics |

**Offer Status Flow:**
```
pending → accepted → completed
    │
    ├──→ rejected
    └──→ withdrawn
```

---

### 10.5 Finance (Payments)

**Files:** `src/features/payments/`, `src/features/withdrawals/`

| File | Purpose |
|------|---------|
| `WalletsPage.tsx` | User wallets list with freeze/adjust actions |
| `TransactionsPage.tsx` | Full transaction ledger |
| `PaymentMethodsPage.tsx` | User payment methods registry |
| `WithdrawalsPage.tsx` | Withdrawal request queue |
| `useFinance.ts` | All finance data hooks + mutations |

**Wallet Hooks:**

| Hook | RPC Function / Edge Function | Purpose |
|------|------------------------------|---------|
| `useWalletsList(filters)` | `get_admin_wallets_list` | Paginated wallet list (search, frozen filter) |
| `useWalletTransactions(walletId)` | `get_admin_wallet_transactions` | Transactions for a specific wallet |
| `useToggleWalletFrozen()` | `admin_toggle_wallet_frozen` | Freeze/unfreeze a wallet |
| `useAdjustWallet()` | Edge: `admin-adjust-wallet` | Credit/debit a wallet manually |

**Transaction Hooks:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useTransactionsLedger(filters)` | `get_admin_transactions_ledger` | Full transaction ledger with discrepancy flag |
| `useDiscrepancyCount()` | `get_admin_ledger_discrepancy_count` | Count of balance discrepancies |

**Transaction Types:**
```
deposit | withdrawal | escrow_hold | escrow_release |
refund | platform_fee | referral_bonus | adjustment
```

**Withdrawal Hooks:**

| Hook | Edge Function | Purpose |
|------|--------------|---------|
| `useWithdrawalRequests(status, search)` | RPC: `get_admin_withdrawal_requests` | Withdrawal queue |
| `useApproveWithdrawal()` | Edge: `admin-approve-withdrawal` | Approve a withdrawal |
| `useRejectWithdrawal()` | Edge: `admin-reject-withdrawal` | Reject with admin notes |

**Withdrawal Status Flow:**
```
PENDING → APPROVED
    │
    └──→ REJECTED
```

**Payment Methods:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `usePaymentMethods(search)` | `get_admin_payment_methods` | List user payment methods |

---

### 10.6 Verification (KYC)

**Files:** `src/features/verification/`

| File | Purpose |
|------|---------|
| `VerificationQueuePage.tsx` | KYC verification queue with keyboard navigation |
| `useVerification.ts` | KYC hooks |

**Types:**
```typescript
interface KycSubmission {
  doc_id, user_id, full_name, profile_image,
  full_name_cnic, cnic_number, issue_date, expiry_date,
  cnic_front_url, cnic_back_url, face_selfie_url,
  rejection_reason, v_status, submitted_at,
  cnic_duplicate: boolean,   // Flags duplicate CNIC numbers
  total_count
}
```

**Hooks:**

| Hook | Target | Purpose |
|------|--------|---------|
| `useVerificationQueue(status, search)` | RPC: `get_verification_queue` | Get pending/approved/rejected submissions |
| `useApproveKyc()` | Edge: `admin-approve-kyc` | Approve KYC (sets v_status=approved) |
| `useRejectKyc()` | Edge: `admin-reject-kyc` | Reject KYC with reason |

**Verification Status Flow:**
```
not_submitted → pending → approved
                   │
                   └──→ rejected → (user resubmits) → pending
```

**Keyboard Shortcuts** (via `useQueueKeyboard`):
- `↑`/`k`: Select previous item
- `↓`/`j`: Select next item
- `a`: Approve selected
- `r`: Reject selected

---

### 10.7 Reviews & Ratings

**Files:** `src/features/reviews/`

| File | Purpose |
|------|---------|
| `ReviewsPage.tsx` | Reviews list with moderation tools |
| `useReviews.ts` | Review data hooks + mutations |

**Types:**
```typescript
interface ReviewRow {
  id, task_id, task_title,
  reviewer_id, reviewer_name, reviewer_image,
  reviewee_id, reviewee_name, reviewee_image,
  reviewer_role, rating, comment,
  is_public, is_flagged, flagged_reason,
  created_at, total_count
}

interface LowRatedUser {
  user_id, full_name, profile_image, role,
  avg_rating, total_reviews, account_status
}
```

**Query Hooks:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useReviewsList(filters)` | `get_admin_reviews_list` | Filtered review list |
| `useLowRatedUsers()` | `get_admin_low_rated_users` | Users with avg rating ≤ 2.5 and ≥ 3 reviews |

**Mutation Hooks:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useToggleFlag()` | `admin_toggle_review_flag` | Flag/unflag a review |
| `useTogglePublic()` | `admin_toggle_review_public` | Show/hide a review publicly |
| `useSoftDeleteReview()` | `admin_soft_delete_review` | Soft-delete a review |

**Review Filters:**
```typescript
interface ReviewsFilters {
  search, is_flagged, reviewer_role,
  min_rating, max_rating, page, pageSize
}
```

---

### 10.8 Messaging Oversight

**Files:** `src/features/messaging-oversight/`

| File | Purpose |
|------|---------|
| `MessagingPage.tsx` | Conversation list + message viewer |
| `useMessaging.ts` | Messaging hooks |

**Types:**
```typescript
interface ConversationRow {
  id, task_id, task_title,
  client_id, client_name, tasker_id, tasker_name,
  last_message_at, last_message_preview,
  client_unread, tasker_unread,
  is_flagged, flag_note, created_at, total_count
}

interface MessageRow {
  id, sender_id, sender_name, sender_image,
  content, message_type, media_url,
  is_read, created_at, total_count
}
```

**Hooks:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useConversations(search, flaggedOnly)` | `get_admin_conversations` | List conversations (filterable by flagged) |
| `useConversationMessages(conversationId)` | `get_admin_conversation_messages` | Load messages for a conversation |
| `useFlagConversation()` | `admin_flag_conversation` | Flag a conversation with note |
| `useResolveFlag()` | `admin_resolve_conversation_flag` | Resolve a flagged conversation |

---

### 10.9 Notifications

**Files:** `src/features/notifications/`

| File | Purpose |
|------|---------|
| `NotificationsPage.tsx` | Notification log + send notification form |
| `useNotifications.ts` | Notification hooks |

**Types:**
```typescript
interface NotificationRow {
  id, user_id, user_name,
  type, title, body, deep_link,
  is_read, sent_at, created_at, total_count
}

interface NotificationStats {
  total, unread, system, today
}
```

**Hooks:**

| Hook | Target | Purpose |
|------|--------|---------|
| `useNotificationsLog(filters)` | RPC: `get_admin_notifications_log` | Notification history |
| `useNotificationStats()` | RPC: `get_admin_notification_stats` | Aggregate stats |
| `useUserSearch(search)` | RPC: `get_admin_user_search` | Search users for targeted notification |
| `useSendNotification()` | Edge: `admin-send-notification` | Send notification (single/segment/broadcast) |

**Notification Targets:**
```typescript
type Target = "single" | "segment" | "broadcast";

// Single: send to specific userId
// Segment: send to users matching { role?, vStatus? }
// Broadcast: send to all users
```

---

### 10.10 Promotions

**Files:** `src/features/promotions/`

| File | Purpose |
|------|---------|
| `PromotionsPage.tsx` | Promotions CRUD management |
| `usePromotions.ts` | Promotion hooks |

**Types:**
```typescript
interface PromotionRow {
  id, title, subtitle, tag, category,
  promo_type, discount_percentage,
  gradient_start, gradient_end,
  is_active, starts_at, expires_at,
  created_at, is_expired, total_count
}
```

**Hooks:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `usePromotions(search, isActive)` | `get_admin_promotions` | List promotions |
| `useUpsertPromotion()` | `admin_upsert_promotion` | Create or update a promotion |

---

### 10.11 Referrals

**File:** `src/features/referrals/ReferralsPage.tsx`

Currently a **placeholder page** (Coming Soon). The referral analytics data is available through the Reports module (`useReferralAnalytics`).

---

### 10.12 Support

**File:** `src/features/support/SupportPage.tsx`

Currently a **placeholder page** (Coming Soon). Support analytics data is available through the Reports module (`useSupportAnalytics`).

---

### 10.13 Reports & Analytics

**Files:** `src/features/reports/`

The reports module provides comprehensive analytics across 10 sections, each with its own data hook and visualization component:

| File | Section | RPC Function |
|------|---------|-------------|
| `ReportsPage.tsx` | Tab container for all report sections | — |
| `useReports.ts` | All analytics data hooks | — |
| `sections/ExecutiveOverview.tsx` | High-level KPIs | `get_executive_overview` |
| `sections/FinancialReports.tsx` | GMV, escrow, withdrawals, revenue by category | `get_financial_analytics` |
| `sections/UserReports.tsx` | User growth, funnel, retention, power users | `get_user_analytics` |
| `sections/MarketplaceReports.tsx` | Task funnel, offer health, marketplace KPIs | `get_marketplace_analytics` |
| `sections/TaskReports.tsx` | Task lifecycle, time metrics, cancellations | `get_task_analytics` |
| `sections/TaskerPerformance.tsx` | Tasker leaderboard, risk indicators | `get_tasker_analytics` |
| `sections/CategoryIntelligence.tsx` | Per-category analytics | `get_category_intelligence` |
| `sections/GeographicReports.tsx` | City-level task & user analytics | `get_geographic_analytics` |
| `sections/VerificationReports.tsx` | KYC submission analytics | `get_verification_analytics` |
| `sections/SupportReports.tsx` | Ticket analytics | `get_support_analytics` |
| `sections/ReferralReports.tsx` | Referral program analytics | `get_referral_analytics` |

**Key Analytics Interfaces:**

```typescript
interface PeriodKPI {
  period, gmv, prev_gmv, new_users, prev_new_users,
  tasks_created, prev_tasks_created, tasks_completed,
  prev_tasks_completed, active_users, completion_rate,
  escrow_held, pending_withdrawals, pending_withdrawal_amount,
  kyc_approval_rate
}

interface FinancialData {
  summary: { gmv, total_escrow, released_payments, refunds, ... },
  wallet_stats: { total_balance, avg_balance, frozen_count, ... },
  withdrawal_metrics: { pending_count, approved_count, ... },
  revenue_by_category, daily_revenue
}

interface UserData {
  growth: { total, new_signups, daily_signups[] },
  funnel: { total_signups → profile_with_phone → kyc_submitted → kyc_approved → posted_task → completed_task },
  retention: { active_1d, active_7d, active_30d, inactive_30d/60d/90d },
  power_users: { top_clients, top_taskers, highest_earners },
  by_city
}

interface MarketplaceData {
  task_funnel: { posted → received_offer → offer_accepted → assigned → started → completed → reviewed },
  offer_health: { total, acceptance_rate, avg_offers_per_task, avg_time_to_first_offer_hrs },
  kpis: { task_success_rate, assignment_rate, cancellation_rate, avg_completion_time_hrs }
}
```

**CSV Export:**
```typescript
function exportCsv(filename: string, headers: string[], rows: (string | number)[][]): void
```
Generates a CSV file and triggers a browser download.

---

### 10.14 Audit Log

**Files:** `src/features/audit-log/`

| File | Purpose |
|------|---------|
| `AuditLogPage.tsx` | Filterable audit log viewer |
| `useAuditLog.ts` | Audit log hooks |

**Types:**
```typescript
interface AuditLogRow {
  id, admin_id, admin_name, admin_email,
  action, target_table, target_id,
  before_data, after_data, notes,
  ip_address, created_at, total_count
}
```

**Hooks:**

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useAuditLog(filters)` | `get_admin_audit_log` | Paginated audit log |
| `useAuditActions()` | `get_admin_audit_actions` | Distinct action types for filter dropdown |
| `useAuditTables()` | `get_admin_audit_tables` | Distinct target tables for filter dropdown |

**Audit Log Filters:**
```typescript
interface AuditFilters {
  search, admin_id, action, target_table, page, pageSize
}
```

---

### 10.15 Settings

**Files:** `src/features/settings/`

| File | Purpose |
|------|---------|
| `AppConfigPage.tsx` | App version, force update, maintenance mode |
| `FAQsPage.tsx` | FAQ CRUD management |
| `AdminTeamPage.tsx` | Admin team user management (super_admin only) |
| `useSettings.ts` | Settings hooks |

**App Config:**
```typescript
interface AppConfig {
  id, latest_version, force_update,
  update_url, min_supported_version,
  maintenance_mode, created_at
}
```

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useAppConfig()` | `get_admin_app_config` | Get current app config |
| `useUpdateAppConfig()` | `admin_update_app_config` | Update app config |

**FAQs:**
```typescript
interface FaqRow {
  id, question, answer, category,
  sort_order, is_active, created_at
}
```

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useFaqs()` | `get_admin_faqs` | List all FAQs |
| `useUpsertFaq()` | `admin_upsert_faq` | Create/update FAQ |
| `useDeleteFaq()` | `admin_delete_faq` | Delete a FAQ |

**Admin Team:**
```typescript
interface AdminUserRow {
  id, auth_user_id, full_name, email,
  role, is_active, last_login_at, created_at
}
```

| Hook | RPC Function | Purpose |
|------|-------------|---------|
| `useAdminTeam()` | `get_admin_team` | List admin users |
| `useUpsertAdminUser()` | `admin_upsert_admin_user` | Create/update admin user |

---

### 10.16 Withdrawals

**File:** `src/features/withdrawals/WithdrawalsPage.tsx`

Renders the withdrawal request queue. Uses hooks from `useFinance.ts`:
- `useWithdrawalRequests()` — list requests by status
- `useApproveWithdrawal()` — approve (via Edge Function)
- `useRejectWithdrawal()` — reject with notes (via Edge Function)

---

### 10.17 Categories

**File:** `src/features/categories/CategoriesPage.tsx`

Category CRUD management. Uses hooks from `useTasks.ts`:
- `useCategories()` — list categories with task counts
- `useUpsertCategory()` — create/update categories

```typescript
interface CategoryRow {
  id, name, icon_name, color_hex,
  is_active, sort_order, created_at,
  task_count, active_task_count
}
```

---

## 11. Reusable Components

### DataTable (`src/components/DataTable.tsx`)

Generic, feature-rich data table built on TanStack Table:

```typescript
interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];   // Column definitions
  data: TData[];                          // Row data
  loading?: boolean;                      // Shows skeleton
  error?: string | null;                  // Shows error state
  onRetry?: () => void;                   // Error retry callback
  onRowClick?: (row: TData) => void;      // Row click handler
  searchKey?: string;                     // Column key for search filter
  searchPlaceholder?: string;
  pageSize?: number;                      // Default: 10
}
```

Features: sorting (with arrows), column filtering, global filtering, client-side pagination, loading skeletons, empty state, error state with retry.

### StatCard (`src/components/StatCard.tsx`)

KPI stat card with:
- Label, value, icon
- Optional trend delta (percentage) with up/down arrow
- Optional glass-card variant
- Auto-colored trend indicators (green=up, red=down)

### StatusBadge (`src/components/StatusBadge.tsx`)

Color-coded badge that maps any status string to a color scheme using the `STATUS_COLOR_MAP` from enums. Shows a colored dot + formatted label.

### ConfirmDialog (`src/components/ConfirmDialog.tsx`)

Modal confirmation dialog with:
- Title, description
- Optional "type to confirm" input for destructive actions
- Variant: default or destructive
- Loading state
- Custom children slot

### StorageImage (`src/components/StorageImage.tsx`)

Renders images from Supabase Storage by:
1. Taking a stored URL (public bucket path)
2. Converting it to a signed URL via `useSignedUrl` hook
3. Showing loading spinner while URL resolves
4. Showing placeholder icon if no image

### DateRangePicker (`src/components/DateRangePicker.tsx`)

Preset-based date range selector:
- Last 7 days, 14 days, 30 days, 90 days
- Returns `{ from: Date, to: Date, label: string }`
- Used throughout dashboard and reports

### PageHeader (`src/components/PageHeader.tsx`)

Standard page header with title, optional description, and action slot (e.g., button).

---

## 12. Custom Hooks

### useAuditedMutation (`src/hooks/useAuditedMutation.ts`)

Wraps `useMutation` to automatically write to `admin_audit_log` after every successful mutation. See [Section 7.2](#72-mutations-with-audit-logging) for details.

### useRealtimeChannel (`src/hooks/useRealtimeChannel.ts`)

Subscribes to Supabase Realtime postgres_changes:

```typescript
interface UseRealtimeOptions {
  channel: string;           // Channel name
  table: string;             // Table to listen on
  schema?: string;           // Default: "public"
  event?: PostgresEvent;     // INSERT | UPDATE | DELETE | * (default: *)
  filter?: string;           // Row filter
  onPayload: (payload) => void;  // Callback
  enabled?: boolean;         // Toggle subscription
}
```

Auto-cleans up subscription on unmount or dependency change.

### useSessionTimeout (`src/hooks/useSessionTimeout.ts`)

30-minute inactivity timer. Monitors mouse, keyboard, scroll, touch events. Signs out with a warning toast on timeout.

### useSignedUrl / useSignedUrls (`src/hooks/useSignedUrl.ts`)

Converts Supabase storage URLs to signed URLs:
- `useSignedUrl(storedUrl)` → single URL
- `useSignedUrls(storedUrls)` → batch resolution
- Handles cancellation for stale requests

### useQueueKeyboard (`src/hooks/useQueueKeyboard.ts`)

Keyboard navigation for queue-style pages (verification queue):

```typescript
interface UseQueueKeyboardOptions<T> {
  items: T[];
  selected: T | null;
  onSelect: (item: T) => void;
  getId: (item: T) => string;
  onApprove?: () => void;    // Triggered by 'a' key
  onReject?: () => void;     // Triggered by 'r' key
}
```

Supports: `↑`/`k` (previous), `↓`/`j` (next), `a` (approve), `r` (reject). Ignores when input/textarea is focused.

---

## 13. Utility Libraries

### `src/lib/utils.ts`

```typescript
cn(...inputs: ClassValue[]): string
```
Merges class names using `clsx` + `tailwind-merge` (resolves Tailwind conflicts).

```typescript
formatCurrency(amount: number): string
```
Formats number as PKR currency: `PKR 1,234`.

```typescript
getInitials(name: string): string
```
Extracts initials from a full name: `"John Doe"` → `"JD"`.

### `src/lib/supabase.ts`

```typescript
supabase: SupabaseClient
```
Singleton Supabase client initialized with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

```typescript
invokeEdgeFunction<T>(name: string, body: Record<string, unknown>): Promise<T>
```
Calls a Supabase Edge Function with JSON body. Handles `FunctionsHttpError` and extracts error messages from the response body.

### `src/lib/storage.ts`

```typescript
getSignedUrl(storedUrl: string | null): Promise<string | null>
```
Converts any Supabase storage URL format to a 1-hour signed URL:
- Full public URL: `https://<ref>.supabase.co/storage/v1/object/public/<bucket>/<path>`
- Generic storage URL: `https://<ref>.supabase.co/storage/v1/object/<bucket>/<path>`
- Bare path: `<bucket>/<path>`
- External URLs: returned as-is

```typescript
getSignedUrls(urls: (string | null)[]): Promise<(string | null)[]>
```
Batch version of `getSignedUrl`.

### `src/lib/queryClient.ts`

React Query client with:
- 30-second stale time
- 1 retry on query failure
- No retry on mutation failure
- No refetch on window focus

---

## 14. Type System & Constants

### Admin Types (`src/types/admin.ts`)

```typescript
type AdminRole = "super_admin" | "admin" | "support_agent" | "finance" | "viewer";

interface AdminUser {
  id: string;
  auth_user_id: string;    // FK to Supabase auth.users
  full_name: string;
  email: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

interface AuditLogEntry {
  id: string;
  admin_id: string;
  action: string;
  target_table: string;
  target_id: string | null;
  before_data: unknown;
  after_data: unknown;
  notes: string | null;
  ip_address: string | null;
  created_at: string;
}
```

### Enums & Status Map (`src/constants/enums.ts`)

**Status Enums:**
| Enum | Values |
|------|--------|
| `TASK_STATUS` | open, assigned, in_progress, completed, cancelled, disputed |
| `OFFER_STATUS` | pending, accepted, rejected, withdrawn, completed |
| `VERIFICATION_STATUS` | not_submitted, pending, approved, rejected |
| `WITHDRAWAL_STATUS` | PENDING, APPROVED, REJECTED |
| `TRANSACTION_TYPE` | deposit, withdrawal, escrow_hold, escrow_release, refund, platform_fee, referral_bonus, adjustment |
| `ACCOUNT_STATUS` | active, suspended, banned |
| `SUPPORT_TICKET_STATUS` | open, in_progress, resolved, closed |
| `TASK_REPORT_STATUS` | open, reviewed, dismissed |
| `ADMIN_ROLES` | super_admin, admin, support_agent, finance, viewer |

**STATUS_COLOR_MAP:**
Maps every status string to `{ bg, text, dot }` Tailwind classes:
- Green: completed, accepted, approved, active, resolved
- Blue: open, in_progress, assigned, reviewed
- Orange: pending, suspended
- Red: cancelled, rejected, banned, disputed
- Gray: withdrawn, closed, dismissed, not_submitted
- Purple: super_admin
- Teal: support_agent

---

## 15. Supabase Integration

### 15.1 Authentication

Uses Supabase Auth with email/password sign-in. The admin panel has a separate `admin_users` table that maps `auth_user_id` to admin roles and permissions. Only users with an active `admin_users` record can access the panel.

### 15.2 Database

All data is accessed through **PostgreSQL RPC functions** (not direct table access). This means:
- Complex queries with joins are handled server-side
- Row Level Security (RLS) is enforced at the function level
- Pagination is server-side (`p_limit`, `p_offset`)
- Results include `total_count` for pagination metadata

### 15.3 Storage

Supabase Storage is used for:
- User profile images
- KYC documents (CNIC front/back, face selfie)
- Task media (images)

All storage URLs are converted to 1-hour signed URLs on the client side.

### 15.4 Edge Functions

Used for privileged operations that need to bypass RLS or perform multi-step transactions:

| Function | Purpose |
|----------|---------|
| `admin-approve-kyc` | Approve KYC verification |
| `admin-reject-kyc` | Reject KYC with reason |
| `admin-suspend-user` | Suspend, ban, or reactivate users |
| `admin-adjust-wallet` | Credit/debit wallet balance |
| `admin-approve-withdrawal` | Approve withdrawal request |
| `admin-reject-withdrawal` | Reject withdrawal request |
| `admin-send-notification` | Send push notifications |

### 15.5 Realtime

Supabase Realtime subscriptions via `useRealtimeChannel` hook for live data updates (e.g., new tasks, status changes).

---

## 16. Edge Functions Used

| Edge Function | Parameters | Used By |
|---------------|-----------|---------|
| `admin-approve-kyc` | `{ userId }` | `useApproveKyc()` |
| `admin-reject-kyc` | `{ userId, reason }` | `useRejectKyc()` |
| `admin-suspend-user` | `{ userId, action, reason }` | `useSuspendUser()` |
| `admin-adjust-wallet` | `{ userId, amount, reason }` | `useAdjustWallet()` |
| `admin-approve-withdrawal` | `{ withdrawalRequestId, notes? }` | `useApproveWithdrawal()` |
| `admin-reject-withdrawal` | `{ withdrawalRequestId, adminNotes }` | `useRejectWithdrawal()` |
| `admin-send-notification` | `{ target, userId?, segment?, title, body?, deepLink? }` | `useSendNotification()` |

---

## 17. Realtime Features

The `useRealtimeChannel` hook enables live subscriptions to Supabase Postgres changes. It can listen for INSERT, UPDATE, DELETE, or all events on any table with optional row-level filtering.

---

## 18. Supabase RPC Functions Reference

Complete list of all PostgreSQL RPC functions called by the admin panel:

### Dashboard
| Function | Purpose |
|----------|---------|
| `get_admin_dashboard_stats` | KPI stats for date range |
| `get_task_volume_series` | Daily task volume series |
| `get_user_growth_series` | Daily user growth series |
| `get_top_categories` | Top N categories by task count |
| `get_city_distribution` | Top N cities by task count |
| `get_recent_admin_activity` | Recent platform activity feed |

### Users
| Function | Purpose |
|----------|---------|
| `get_admin_users_list` | Paginated, filtered user list |
| `get_admin_user_detail` | Full user detail with relations |
| `get_admin_user_tasks` | User's task history |
| `get_admin_user_offers` | User's offer history |
| `get_admin_user_transactions` | User's wallet transactions |
| `get_admin_user_reviews` | User's review history |
| `get_admin_user_search` | Quick user search (for notification targeting) |
| `get_blocked_users_list` | Blocked user pairs |
| `get_task_reports_list` | Task reports/flags |
| `admin_update_task_report` | Update report status |
| `admin_toggle_review_flag` | Flag/unflag a review |

### Tasks
| Function | Purpose |
|----------|---------|
| `get_admin_tasks_list` | Paginated, filtered task list |
| `get_admin_task_detail` | Full task detail |
| `get_admin_map_tasks` | Tasks with coordinates for map |
| `get_admin_categories` | Category list with counts |
| `admin_upsert_category` | Create/update category |
| `admin_force_cancel_task` | Force-cancel a task |

### Offers
| Function | Purpose |
|----------|---------|
| `get_admin_offers_list` | Paginated offer list |
| `get_admin_offer_stats` | Offer aggregate stats |

### Finance
| Function | Purpose |
|----------|---------|
| `get_admin_wallets_list` | Paginated wallet list |
| `get_admin_wallet_transactions` | Wallet transaction history |
| `admin_toggle_wallet_frozen` | Freeze/unfreeze wallet |
| `get_admin_transactions_ledger` | Full transaction ledger |
| `get_admin_ledger_discrepancy_count` | Balance discrepancy count |
| `get_admin_withdrawal_requests` | Withdrawal request queue |
| `get_admin_payment_methods` | User payment methods |

### Verification
| Function | Purpose |
|----------|---------|
| `get_verification_queue` | KYC submission queue |

### Reviews
| Function | Purpose |
|----------|---------|
| `get_admin_reviews_list` | Filtered review list |
| `get_admin_low_rated_users` | Low-rated users alert |
| `admin_toggle_review_flag` | Flag/unflag review |
| `admin_toggle_review_public` | Toggle review visibility |
| `admin_soft_delete_review` | Soft-delete a review |

### Messaging
| Function | Purpose |
|----------|---------|
| `get_admin_conversations` | Conversation list |
| `get_admin_conversation_messages` | Messages in a conversation |
| `admin_flag_conversation` | Flag a conversation |
| `admin_resolve_conversation_flag` | Resolve conversation flag |

### Notifications
| Function | Purpose |
|----------|---------|
| `get_admin_notifications_log` | Notification history |
| `get_admin_notification_stats` | Notification stats |

### Promotions
| Function | Purpose |
|----------|---------|
| `get_admin_promotions` | Promotion list |
| `admin_upsert_promotion` | Create/update promotion |

### Audit Log
| Function | Purpose |
|----------|---------|
| `get_admin_audit_log` | Paginated audit log |
| `get_admin_audit_actions` | Distinct action types |
| `get_admin_audit_tables` | Distinct target tables |

### Settings
| Function | Purpose |
|----------|---------|
| `get_admin_app_config` | App config |
| `admin_update_app_config` | Update app config |
| `get_admin_faqs` | FAQ list |
| `admin_upsert_faq` | Create/update FAQ |
| `admin_delete_faq` | Delete FAQ |
| `get_admin_team` | Admin team list |
| `admin_upsert_admin_user` | Create/update admin user |

### Reports & Analytics
| Function | Purpose |
|----------|---------|
| `get_executive_overview` | Executive KPIs |
| `get_financial_analytics` | Financial deep-dive |
| `get_user_analytics` | User growth, funnel, retention |
| `get_marketplace_analytics` | Marketplace health |
| `get_task_analytics` | Task lifecycle analytics |
| `get_tasker_analytics` | Tasker performance |
| `get_category_intelligence` | Per-category analytics |
| `get_geographic_analytics` | City-level analytics |
| `get_verification_analytics` | KYC analytics |
| `get_support_analytics` | Support ticket analytics |
| `get_referral_analytics` | Referral program analytics |

---

## 19. Environment Setup

### Required Environment Variables

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### Install & Run

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Type-check and build for production
npm run build

# Preview production build
npm run preview
```

### Supabase Prerequisites

The following must exist in your Supabase project:
1. **Tables:** `admin_users`, `admin_audit_log`, `users`, `tasks`, `offers`, `wallets`, `wallet_transactions`, `reviews`, `conversations`, `messages`, `notifications`, `promotions`, `faqs`, `app_config`, `categories`, `kyc_documents`, `withdrawal_requests`, `blocked_users`, `task_reports`, `payment_methods`, `conversation_flags`
2. **RPC Functions:** All functions listed in [Section 18](#18-supabase-rpc-functions-reference)
3. **Edge Functions:** All functions listed in [Section 16](#16-edge-functions-used)
4. **Storage Buckets:** For profile images, KYC documents, task media

---

## 20. Flow Diagrams

### 20.1 Login Flow

```
User visits /login
    │
    ▼
Enter email + password (validated by Zod)
    │
    ▼
supabase.auth.signInWithPassword()
    │
    ├── Error → Toast error message
    │
    └── Success → Fetch admin_users record by auth_user_id
                    │
                    ├── Not found / inactive → Sign out + "Not authorized" error
                    │
                    └── Found → Update last_login_at
                                  → Set AuthContext state
                                  → Redirect to /
```

### 20.2 KYC Verification Flow

```
User submits KYC documents (CNIC front/back, selfie) via mobile app
    │
    ▼
Status: pending → appears in Verification Queue
    │
    ▼
Admin reviews documents (can view CNIC images, selfie, detect duplicates)
    │
    ├── Press 'a' or click Approve
    │     └── invokeEdgeFunction("admin-approve-kyc")
    │           → v_status = "approved"
    │           → Audit log entry created
    │
    └── Press 'r' or click Reject
          └── Enter rejection reason
              └── invokeEdgeFunction("admin-reject-kyc")
                    → v_status = "rejected"
                    → Audit log entry created
```

### 20.3 Withdrawal Processing Flow

```
User requests withdrawal from wallet (mobile app)
    │
    ▼
Status: PENDING → appears in Withdrawals queue
    │
    ▼
Finance admin reviews request
    │
    ├── Approve → invokeEdgeFunction("admin-approve-withdrawal")
    │     → Deducts from wallet
    │     → Status: APPROVED
    │     → Audit log entry
    │
    └── Reject → Enter admin notes
          → invokeEdgeFunction("admin-reject-withdrawal")
          → Refunds to wallet
          → Status: REJECTED
          → Audit log entry
```

### 20.4 Task Lifecycle

```
Client posts task (open)
    │
    ▼
Taskers submit offers (pending)
    │
    ▼
Client accepts an offer → Task: assigned, Offer: accepted
    │
    ▼
Tasker starts work → Task: in_progress
    │
    ├── Tasker completes → Task: completed
    │     → Escrow released to tasker
    │     → Both parties can leave reviews
    │
    ├── Either party cancels → Task: cancelled
    │     → Escrow refunded to client
    │
    └── Dispute raised → Task: disputed
          → Admin reviews and resolves
```

### 20.5 Admin Mutation Audit Flow

```
Admin clicks action button (e.g., "Suspend User")
    │
    ▼
useAuditedMutation executes:
    │
    ├── 1. Run mutationFn (supabase.rpc or Edge Function)
    │
    ├── 2. On success: write to admin_audit_log
    │       { admin_id, action, target_table, target_id, before_data, after_data, notes }
    │
    ├── 3. Invalidate related React Query cache keys
    │
    └── 4. Show toast notification (success or error)
```

---

## Summary

The TaskConnect Admin Service is a comprehensive, production-grade admin panel covering the full lifecycle of a task marketplace. Key architectural decisions:

- **Feature-based code organization** — each domain has its own folder with pages, hooks, and types
- **All database access via Supabase RPC functions** — no direct table queries, enabling complex server-side logic
- **Automatic audit logging** — every admin mutation is recorded via `useAuditedMutation`
- **Role-based access control** — 5 admin roles with route-level and UI-level guards
- **Server-side pagination** — consistent `p_limit`/`p_offset` pattern across all list views
- **Edge Functions for privileged operations** — wallet adjustments, KYC, withdrawals, notifications
- **Dark mode support** — system/light/dark with Zustand persistence
- **Keyboard shortcuts** — `/` for search, `j/k/↑/↓` for queue navigation, `a/r` for approve/reject
- **30-minute session timeout** — auto-logout on inactivity
- **Signed URLs for storage** — secure access to Supabase Storage files
