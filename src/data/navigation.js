export const navigationGroups = [
  { type: 'page', id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  {
    type: 'group',
    id: 'user-management',
    label: 'User Management',
    icon: 'users',
    items: [
      { id: 'users', label: 'Users' },
      { id: 'blocked-users', label: 'Blocked Users' },
      { id: 'user-documents', label: 'User Documents' },
      { id: 'wallet-transactions', label: 'Wallet Transactions' },
    ],
  },
  {
    type: 'group',
    id: 'task-management',
    label: 'Task Management',
    icon: 'request',
    items: [
      { id: 'all-tasks', label: 'All Tasks' },
      { id: 'categories', label: 'Categories' },
      { id: 'task-offers', label: 'Task Offers' },
      { id: 'task-media', label: 'Task Media' },
    ],
  },
  {
    type: 'group',
    id: 'communication',
    label: 'Communication',
    icon: 'notification',
    items: [
      { id: 'conversations', label: 'Conversations' },
      { id: 'messages', label: 'Messages' },
      { id: 'notifications', label: 'Notifications' },
      { id: 'support-tickets', label: 'Support Tickets' },
      { id: 'support-messages', label: 'Support Messages' },
    ],
  },
  {
    type: 'group',
    id: 'financial',
    label: 'Financial',
    icon: 'payment',
    items: [
      { id: 'payment-methods', label: 'Payment Methods' },
      { id: 'transactions', label: 'Transactions' },
      { id: 'promotions', label: 'Promotions' },
      { id: 'referrals', label: 'Referrals' },
    ],
  },
  {
    type: 'group',
    id: 'reviews-ratings',
    label: 'Reviews & Ratings',
    icon: 'review',
    items: [{ id: 'reviews', label: 'Reviews' }],
  },
  {
    type: 'group',
    id: 'saved-data',
    label: 'Saved Data',
    icon: 'category',
    items: [
      { id: 'bookmarks', label: 'Bookmarks' },
      { id: 'saved-locations', label: 'Saved Locations' },
    ],
  },
  { type: 'page', id: 'social-accounts', label: 'Social Accounts', icon: 'provider' },
  {
    type: 'group',
    id: 'settings',
    label: 'Settings',
    icon: 'shield',
    items: [
      { id: 'app-config', label: 'App Config' },
      { id: 'faqs', label: 'FAQs' },
    ],
  },
  {
    type: 'group',
    id: 'analytics',
    label: 'Analytics',
    icon: 'report',
    items: [
      { id: 'user-analytics', label: 'User Analytics' },
      { id: 'revenue-reports', label: 'Revenue Reports' },
      { id: 'task-reports', label: 'Task Reports' },
    ],
  },
]

export function getDefaultRouteId() {
  return 'dashboard'
}

export function getRouteIdFromHash(hash) {
  const raw = String(hash || '').replace('#', '').trim()
  const cleaned = raw.split('?')[0]
  const authRoutes = ['login', 'forgot-password']
  if (!cleaned) {
    return getDefaultRouteId()
  }

  if (authRoutes.includes(cleaned)) {
    return cleaned
  }

  for (const group of navigationGroups) {
    if (group.type === 'page' && group.id === cleaned) {
      return group.id
    }

    if (group.type === 'group') {
      if (group.id === cleaned) {
        return group.items[0]?.id ?? getDefaultRouteId()
      }

      const item = group.items.find((entry) => entry.id === cleaned)
      if (item) {
        return item.id
      }
    }
  }

  return getDefaultRouteId()
}