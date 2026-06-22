import React, { useEffect, useMemo, useState } from 'react'
import { AdminShell } from './components/AdminShell'
import { ProtectedRoute } from './components/ProtectedRoute'
import { getDefaultRouteId, getRouteIdFromHash, navigationGroups } from './data/navigation'
import {
  AppConfigPage,
  BlockedUsersPage,
  BookmarksPage,
  CategoriesPage,
  ConversationsPage,
  DashboardPage,
  FAQsPage,
  ForgotPasswordPage,
  LoginPage,
  MessagesPage,
  NotificationsPage,
  PaymentMethodsPage,
  Profile,
  PromotionsPage,
  ReferralsPage,
  RevenueReportsPage,
  ReviewsPage,
  SavedLocationsPage,
  SocialAccountsPage,
  SupportMessagesPage,
  SupportTicketsPage,
  TaskManagementPage,
  TaskMediaPage,
  TaskOffersPage,
  TaskReportsPage,
  TransactionsPage,
  UserAnalyticsPage,
  UserDocumentsPage,
  UsersPage,
  WalletTransactionsPage,
} from './pages/routePages'
import { AdminProvider } from './context/AdminContext'
import { AuthProvider, useAuth } from './context/AuthProvider'
import { useAdmin } from './hooks/useAdmin'
import { resolveDashboardStats } from './services/adminApi'

const pageMap = {
  dashboard: DashboardPage,
  users: UsersPage,
  'blocked-users': BlockedUsersPage,
  'user-documents': UserDocumentsPage,
  'wallet-transactions': WalletTransactionsPage,
  'all-tasks': TaskManagementPage,
  categories: CategoriesPage,
  'task-offers': TaskOffersPage,
  'task-media': TaskMediaPage,
  conversations: ConversationsPage,
  messages: MessagesPage,
  notifications: NotificationsPage,
  'support-tickets': SupportTicketsPage,
  'support-messages': SupportMessagesPage,
  'payment-methods': PaymentMethodsPage,
  transactions: TransactionsPage,
  promotions: PromotionsPage,
  referrals: ReferralsPage,
  reviews: ReviewsPage,
  bookmarks: BookmarksPage,
  'saved-locations': SavedLocationsPage,
  'social-accounts': SocialAccountsPage,
  'app-config': AppConfigPage,
  faqs: FAQsPage,
  'user-analytics': UserAnalyticsPage,
  'revenue-reports': RevenueReportsPage,
  'task-reports': TaskReportsPage,
  login: LoginPage,
  'forgot-password': ForgotPasswordPage,
  profile: Profile,
}

const authRoutes = ['login', 'forgot-password']

function getSectionFromHash() {
  return getRouteIdFromHash(window.location.hash)
}

function RoutedApp() {
  const { state } = useAdmin()
  const { session, loading, devAccess } = useAuth()
  const [activeSection, setActiveSection] = useState(getSectionFromHash)

  useEffect(() => {
    const onHashChange = () => setActiveSection(getSectionFromHash())
    window.addEventListener('hashchange', onHashChange)
    const isAuthed = Boolean(session || devAccess)

    if (!window.location.hash) {
      window.location.hash = isAuthed ? `#${getDefaultRouteId()}` : '#login'
    }

    if (!isAuthed && !authRoutes.includes(getSectionFromHash())) {
      window.location.hash = '#login'
    }

    if (isAuthed && authRoutes.includes(getSectionFromHash())) {
      window.location.hash = '#dashboard'
    }

    return () => window.removeEventListener('hashchange', onHashChange)
  }, [session, devAccess])

  const ActivePage = useMemo(() => pageMap[activeSection] ?? DashboardPage, [activeSection])

  if (authRoutes.includes(activeSection)) {
    if (!loading && (session || devAccess)) {
      window.location.hash = '#dashboard'
      return null
    }

    return activeSection === 'forgot-password' ? <ForgotPasswordPage /> : <LoginPage />
  }

  return (
    <ProtectedRoute>
      <AdminShell
        sections={navigationGroups}
        activeSection={activeSection}
        stats={resolveDashboardStats(state)}
        onNavigate={(section) => {
          window.location.hash = `#${section}`
        }}
      >
        <ActivePage />
      </AdminShell>
    </ProtectedRoute>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AdminProvider>
        <RoutedApp />
      </AdminProvider>
    </AuthProvider>
  )
}