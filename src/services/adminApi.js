import { createSeedState } from '../data/mockData'

const STORAGE_KEY = 'local-service-admin-state'

function clone(value) {
  return JSON.parse(JSON.stringify(value))
}

export function loadAdminSnapshot() {
  if (typeof window === 'undefined') {
    return { ...createSeedState() }
  }

  const storedState = window.localStorage.getItem(STORAGE_KEY)

  try {
    const parsedState = storedState ? JSON.parse(storedState) : createSeedState()
    return {
      ...createSeedState(),
      ...parsedState,
    }
  } catch {
    return { ...createSeedState() }
  }
}

export function saveAdminSnapshot(state) {
  if (typeof window === 'undefined') {
    return
  }

  const snapshot = clone({ ...state })
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
    requests: snapshot.requests,
    users: snapshot.users,
    providers: snapshot.providers,
    cnicVerifications: snapshot.cnicVerifications,
    notifications: snapshot.notifications,
    activityFeed: snapshot.activityFeed,
    categories: snapshot.categories,
    taskOffers: snapshot.taskOffers,
    taskMedia: snapshot.taskMedia,
    conversations: snapshot.conversations,
    messages: snapshot.messages,
    supportTickets: snapshot.supportTickets,
    supportMessages: snapshot.supportMessages,
    blockedUsers: snapshot.blockedUsers,
    userDocuments: snapshot.userDocuments,
    wallets: snapshot.wallets,
    paymentMethods: snapshot.paymentMethods,
    walletTransactions: snapshot.walletTransactions,
    promotions: snapshot.promotions,
    referrals: snapshot.referrals,
    bookmarks: snapshot.bookmarks,
    savedLocations: snapshot.savedLocations,
    socialAccounts: snapshot.socialAccounts,
    appConfig: snapshot.appConfig,
    faqs: snapshot.faqs,
    payments: snapshot.payments,
    reviews: snapshot.reviews,
  }))
}

export function resolveDashboardStats(state) {
  const totalRequests = state.requests.length
  const pendingRequests = state.requests.filter((request) => String(request.status || '').toLowerCase() === 'open').length
  const completedRequests = state.requests.filter((request) => String(request.status || '').toLowerCase() === 'completed').length
  const totalTaskers = state.users.filter((user) => ['tasker', 'both'].includes(String(user.role || '').toLowerCase())).length
  const unreadNotifications = state.notifications.filter((item) => !(item.read || item.is_read)).length

  return [
    { label: 'Total users', value: String(state.users.length), change: '+12.4%', tone: 'blue', href: '#users?tab=profiles' },
    { label: 'Taskers', value: String(totalTaskers), change: '+8.1%', tone: 'teal', href: '#users?tab=profiles&role=tasker' },
    { label: 'Total requests', value: String(totalRequests), change: '+17.8%', tone: 'amber', href: '#all-tasks' },
    { label: 'Completed requests', value: String(completedRequests), change: '+21.3%', tone: 'green', href: '#all-tasks?status=completed' },
    { label: 'Pending requests', value: String(pendingRequests), change: '-6.2%', tone: 'rose', href: '#all-tasks?status=open' },
    { label: 'Unread notifications', value: String(unreadNotifications), change: '+0.2', tone: 'violet', href: '#notifications?filter=unread' },
  ]
}

export function isValidCnic(value) {
  return /^\d{5}-\d{7}-\d{1}$/.test(value.trim())
}

export function createId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
}

export function mapStatusTone(status) {
  const value = String(status).toLowerCase()
  if (value.includes('approved') || value.includes('completed') || value.includes('verified')) return 'green'
  if (value.includes('active') || value.includes('in_progress') || value.includes('assigned')) return 'blue'
  if (value.includes('open') || value.includes('pending') || value.includes('limited') || value.includes('review')) return 'amber'
  if (value.includes('rejected') || value.includes('suspended') || value.includes('cancelled')) return 'rose'
  if (value.includes('read')) return 'blue'
  return 'default'
}
