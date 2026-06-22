import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from 'react'
import { createSeedState } from '../data/mockData'
import { createId, isValidCnic, loadAdminSnapshot, saveAdminSnapshot } from '../services/adminApi'
import { isSupabaseConfigured, supabase } from '../supabase'

const AdminContext = createContext(null)

function createDefaultState() {
  return {
    ...createSeedState(),
    loading: false,
    error: null,
  }
}

function reducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return { ...state, ...action.payload, loading: false, error: null }
    case 'SET_ERROR':
      return { ...state, error: action.error, loading: false }
    case 'SET_LOADING':
      return { ...state, loading: action.loading }
    case 'ADD_REQUEST':
      return { ...state, requests: [action.request, ...state.requests], activityFeed: [action.activity, ...state.activityFeed] }
    case 'UPDATE_REQUEST':
      return { ...state, requests: state.requests.map((request) => (request.id === action.request.id ? action.request : request)) }
    case 'DELETE_REQUEST':
      return { ...state, requests: state.requests.filter((request) => request.id !== action.id) }
    case 'ADD_USER':
      return { ...state, users: [action.user, ...state.users] }
    case 'UPDATE_USER':
      return { ...state, users: state.users.map((user) => (user.id === action.user.id ? action.user : user)) }
    case 'DELETE_USER':
      return { ...state, users: state.users.filter((user) => user.id !== action.id) }
    case 'ADD_CATEGORY':
      return { ...state, categories: [action.category, ...state.categories] }
    case 'ADD_PROVIDER':
      return { ...state, providers: [action.provider, ...state.providers] }
    case 'UPDATE_PROVIDER':
      return { ...state, providers: state.providers.map((provider) => (provider.id === action.provider.id ? action.provider : provider)) }
    case 'ADD_CNIC':
      return { ...state, cnicVerifications: [action.record, ...state.cnicVerifications] }
    case 'UPDATE_CNIC':
      return { ...state, cnicVerifications: state.cnicVerifications.map((record) => (record.id === action.record.id ? action.record : record)) }
    case 'MARK_NOTIFICATION_READ':
      return { ...state, notifications: state.notifications.map((item) => (item.id === action.id ? { ...item, read: true, is_read: true } : item)) }
    case 'ADD_NOTIFICATION':
      return { ...state, notifications: [action.notification, ...state.notifications] }
    case 'SET_BLOCKED_USERS':
      return { ...state, blockedUsers: action.blockedUsers, loading: false, error: null }
    case 'SET_USER_DOCUMENTS':
      return { ...state, userDocuments: action.userDocuments, loading: false, error: null }
    default:
      return state
  }
}

export function AdminProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => {
    const snapshot = loadAdminSnapshot()
    return { ...createDefaultState(), ...snapshot }
  })

  const refreshCoreStats = useCallback(async () => {
    if (!isSupabaseConfigured) {
      return
    }

    dispatch({ type: 'SET_LOADING', loading: true })

    try {
      const [tasksResult, usersResult, notificationsResult] = await Promise.all([
        supabase.from('tasks').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }),
      ])

      if (tasksResult.error) throw tasksResult.error
      if (usersResult.error) throw usersResult.error
      if (notificationsResult.error) throw notificationsResult.error

      dispatch({
        type: 'HYDRATE',
        payload: {
          ...state,
          requests: tasksResult.data ?? state.requests,
          users: usersResult.data ?? state.users,
          notifications: notificationsResult.data ?? state.notifications,
        },
      })
    } catch (fetchError) {
      dispatch({
        type: 'SET_ERROR',
        error: fetchError instanceof Error ? fetchError.message : 'Unable to refresh dashboard stats.',
      })
    } finally {
      dispatch({ type: 'SET_LOADING', loading: false })
    }
  }, [state])

  const refreshBlockedUsers = useCallback(async () => {
    if (!isSupabaseConfigured) {
      return
    }

    dispatch({ type: 'SET_LOADING', loading: true })

    try {
      const { data, error } = await supabase
        .from('blocked_users')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      dispatch({ type: 'SET_BLOCKED_USERS', blockedUsers: data ?? [] })
    } catch (fetchError) {
      dispatch({
        type: 'SET_ERROR',
        error: fetchError instanceof Error ? fetchError.message : 'Unable to load blocked users.',
      })
    } finally {
      dispatch({ type: 'SET_LOADING', loading: false })
    }
  }, [])

  const refreshUserDocuments = useCallback(async () => {
    if (!isSupabaseConfigured) {
      return
    }

    dispatch({ type: 'SET_LOADING', loading: true })

    try {
      const { data, error } = await supabase
        .from('user_documents')
        .select('*')
        .order('submitted_at', { ascending: false })
      if (error) throw error
      dispatch({ type: 'SET_USER_DOCUMENTS', userDocuments: data ?? [] })
    } catch (fetchError) {
      dispatch({
        type: 'SET_ERROR',
        error: fetchError instanceof Error ? fetchError.message : 'Unable to load user documents.',
      })
    } finally {
      dispatch({ type: 'SET_LOADING', loading: false })
    }
  }, [])

  useEffect(() => {
    saveAdminSnapshot(state)
  }, [state])

  useEffect(() => {
    let active = true

    async function hydrateFromSupabase() {
      if (!isSupabaseConfigured) {
        return
      }

      dispatch({ type: 'SET_LOADING', loading: true })

      const [requestsResult, usersResult, providersResult, cnicResult, notificationsResult, categoriesResult, paymentsResult, reviewsResult, taskOffersResult, taskMediaResult, conversationsResult, messagesResult, supportTicketsResult, supportMessagesResult, blockedUsersResult, userDocumentsResult, walletsResult, paymentMethodsResult, walletTransactionsResult, promotionsResult, referralsResult, bookmarksResult, savedLocationsResult, socialAccountsResult, appConfigResult, faqsResult] = await Promise.allSettled([
        supabase.from('tasks').select('*').order('created_at', { ascending: false }),
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('providers').select('*').order('created_at', { ascending: false }),
        supabase.from('cnic_verifications').select('*').order('created_at', { ascending: false }),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }),
        supabase.from('categories').select('*').order('name', { ascending: true }),
        supabase.from('payments').select('*').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
        supabase.from('task_offers').select('*').order('created_at', { ascending: false }),
        supabase.from('task_media').select('*').order('created_at', { ascending: false }),
        supabase.from('conversations').select('*').order('last_message_at', { ascending: false }),
        supabase.from('messages').select('*').order('created_at', { ascending: false }),
        supabase.from('support_tickets').select('*').order('created_at', { ascending: false }),
        supabase.from('support_messages').select('*').order('created_at', { ascending: false }),
        supabase.from('blocked_users').select('*').order('created_at', { ascending: false }),
        supabase.from('user_documents').select('*').order('submitted_at', { ascending: false }),
        supabase.from('wallets').select('*').order('created_at', { ascending: false }),
        supabase.from('payment_methods').select('*').order('created_at', { ascending: false }),
        supabase.from('wallet_transactions').select('*').order('created_at', { ascending: false }),
        supabase.from('promotions').select('*').order('created_at', { ascending: false }),
        supabase.from('referrals').select('*').order('created_at', { ascending: false }),
        supabase.from('bookmarks').select('*').order('created_at', { ascending: false }),
        supabase.from('saved_locations').select('*').order('created_at', { ascending: false }),
        supabase.from('social_accounts').select('*').order('created_at', { ascending: false }),
        supabase.from('app_config').select('*').order('created_at', { ascending: false }),
        supabase.from('faqs').select('*').order('sort_order', { ascending: true }),
      ])

      if (!active) {
        return
      }

      const nextState = {
        ...state,
        requests: requestsResult.status === 'fulfilled' && !requestsResult.value.error ? (requestsResult.value.data ?? state.requests) : state.requests,
        users: usersResult.status === 'fulfilled' && !usersResult.value.error ? (usersResult.value.data ?? state.users) : state.users,
        providers: providersResult.status === 'fulfilled' && !providersResult.value.error ? (providersResult.value.data ?? state.providers) : state.providers,
        cnicVerifications: cnicResult.status === 'fulfilled' && !cnicResult.value.error ? (cnicResult.value.data ?? state.cnicVerifications) : state.cnicVerifications,
        notifications: notificationsResult.status === 'fulfilled' && !notificationsResult.value.error ? (notificationsResult.value.data ?? state.notifications) : state.notifications,
        categories: categoriesResult.status === 'fulfilled' && !categoriesResult.value.error ? (categoriesResult.value.data ?? state.categories) : state.categories,
        payments: paymentsResult.status === 'fulfilled' && !paymentsResult.value.error ? (paymentsResult.value.data ?? state.payments) : state.payments,
        reviews: reviewsResult.status === 'fulfilled' && !reviewsResult.value.error ? (reviewsResult.value.data ?? state.reviews) : state.reviews,
        taskOffers: taskOffersResult.status === 'fulfilled' && !taskOffersResult.value.error ? (taskOffersResult.value.data ?? state.taskOffers) : state.taskOffers,
        taskMedia: taskMediaResult.status === 'fulfilled' && !taskMediaResult.value.error ? (taskMediaResult.value.data ?? state.taskMedia) : state.taskMedia,
        conversations: conversationsResult.status === 'fulfilled' && !conversationsResult.value.error ? (conversationsResult.value.data ?? state.conversations) : state.conversations,
        messages: messagesResult.status === 'fulfilled' && !messagesResult.value.error ? (messagesResult.value.data ?? state.messages) : state.messages,
        supportTickets: supportTicketsResult.status === 'fulfilled' && !supportTicketsResult.value.error ? (supportTicketsResult.value.data ?? state.supportTickets) : state.supportTickets,
        supportMessages: supportMessagesResult.status === 'fulfilled' && !supportMessagesResult.value.error ? (supportMessagesResult.value.data ?? state.supportMessages) : state.supportMessages,
        blockedUsers: blockedUsersResult.status === 'fulfilled' && !blockedUsersResult.value.error ? (blockedUsersResult.value.data ?? state.blockedUsers) : state.blockedUsers,
        userDocuments: userDocumentsResult.status === 'fulfilled' && !userDocumentsResult.value.error ? (userDocumentsResult.value.data ?? state.userDocuments) : state.userDocuments,
        wallets: walletsResult.status === 'fulfilled' && !walletsResult.value.error ? (walletsResult.value.data ?? state.wallets) : state.wallets,
        paymentMethods: paymentMethodsResult.status === 'fulfilled' && !paymentMethodsResult.value.error ? (paymentMethodsResult.value.data ?? state.paymentMethods) : state.paymentMethods,
        walletTransactions: walletTransactionsResult.status === 'fulfilled' && !walletTransactionsResult.value.error ? (walletTransactionsResult.value.data ?? state.walletTransactions) : state.walletTransactions,
        promotions: promotionsResult.status === 'fulfilled' && !promotionsResult.value.error ? (promotionsResult.value.data ?? state.promotions) : state.promotions,
        referrals: referralsResult.status === 'fulfilled' && !referralsResult.value.error ? (referralsResult.value.data ?? state.referrals) : state.referrals,
        bookmarks: bookmarksResult.status === 'fulfilled' && !bookmarksResult.value.error ? (bookmarksResult.value.data ?? state.bookmarks) : state.bookmarks,
        savedLocations: savedLocationsResult.status === 'fulfilled' && !savedLocationsResult.value.error ? (savedLocationsResult.value.data ?? state.savedLocations) : state.savedLocations,
        socialAccounts: socialAccountsResult.status === 'fulfilled' && !socialAccountsResult.value.error ? (socialAccountsResult.value.data ?? state.socialAccounts) : state.socialAccounts,
        appConfig: appConfigResult.status === 'fulfilled' && !appConfigResult.value.error ? (appConfigResult.value.data ?? state.appConfig) : state.appConfig,
        faqs: faqsResult.status === 'fulfilled' && !faqsResult.value.error ? (faqsResult.value.data ?? state.faqs) : state.faqs,
      }

      dispatch({ type: 'HYDRATE', payload: nextState })
    }

    hydrateFromSupabase().finally(() => {
      if (active) {
        dispatch({ type: 'SET_LOADING', loading: false })
      }
    })

    return () => {
      active = false
    }
  }, [])

  const actions = useMemo(() => ({
    refreshCoreStats,
    refreshBlockedUsers,
    refreshUserDocuments,
    createRequest: async (payload) => {
      dispatch({ type: 'SET_LOADING', loading: true })
      const request = {
        id: createId('RQ'),
        requester: payload.requester,
        providerId: payload.providerId || '',
        provider: payload.provider || 'Unassigned',
        service: payload.service,
        city: payload.city,
        status: payload.status,
        priority: payload.priority,
        amount: payload.amount,
        scheduled: payload.scheduled,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        notes: payload.notes,
        timeline: [{ time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: 'Request created in the admin panel.' }],
      }
      dispatch({ type: 'ADD_REQUEST', request, activity: { id: createId('activity'), title: `${request.id} created`, body: `${request.service} request added for ${request.city}.`, time: 'Just now' } })
      dispatch({ type: 'SET_LOADING', loading: false })
      return request
    },
    updateRequest: async (id, updates) => {
      const current = state.requests.find((request) => request.id === id)
      if (!current) throw new Error('Request not found')
      const request = { ...current, ...updates, updatedAt: new Date().toISOString(), timeline: [...current.timeline, { time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: updates.timelineNote || 'Request updated by admin.' }] }
      dispatch({ type: 'UPDATE_REQUEST', request })
      return request
    },
    deleteRequest: async (id) => {
      dispatch({ type: 'DELETE_REQUEST', id })
    },
    addUser: async (payload) => {
      const user = { id: createId('user'), ...payload }
      dispatch({ type: 'ADD_USER', user })
      return user
    },
    updateUser: async (id, updates) => {
      const current = state.users.find((user) => user.id === id)
      if (!current) throw new Error('User not found')
      const user = { ...current, ...updates }
      dispatch({ type: 'UPDATE_USER', user })
      return user
    },
    deleteUser: async (id) => dispatch({ type: 'DELETE_USER', id }),
    addCategory: async (payload) => {
      const category = { id: createId('category'), ...payload }
      dispatch({ type: 'ADD_CATEGORY', category })
      return category
    },
    addProvider: async (payload) => {
      const provider = { id: createId('provider'), ...payload }
      dispatch({ type: 'ADD_PROVIDER', provider })
      return provider
    },
    updateProvider: async (id, updates) => {
      const current = state.providers.find((provider) => provider.id === id)
      if (!current) throw new Error('Provider not found')
      const provider = { ...current, ...updates }
      dispatch({ type: 'UPDATE_PROVIDER', provider })
      return provider
    },
    submitCnic: async (payload) => {
      if (!isValidCnic(payload.cnic)) {
        throw new Error('CNIC must match #####-#######-# format.')
      }
      const record = {
        id: createId('CNIC'),
        name: payload.name,
        cnic: payload.cnic,
        role: payload.role,
        status: 'Pending',
        biometricStatus: 'Pending',
        submittedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        frontPreview: payload.frontPreview || '',
        backPreview: payload.backPreview || '',
        selfiePreview: payload.selfiePreview || '',
        logs: [{ time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: 'New verification submitted.' }],
      }
      dispatch({ type: 'ADD_CNIC', record })
      return record
    },
    reviewCnic: async (id, decision, note) => {
      const current = state.cnicVerifications.find((record) => record.id === id)
      if (!current) throw new Error('CNIC record not found')
      const record = {
        ...current,
        status: decision,
        biometricStatus: decision === 'Approved' ? 'Passed' : 'Failed',
        updatedAt: new Date().toISOString(),
        logs: [...current.logs, { time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), note: note || `Verification ${decision.toLowerCase()}.` }],
      }
      dispatch({ type: 'UPDATE_CNIC', record })
      return record
    },
    addNotification: async (payload) => {
      const notification = { id: createId('notif'), ...payload, read: false }
      dispatch({ type: 'ADD_NOTIFICATION', notification })
      return notification
    },
    markNotificationRead: (id) => dispatch({ type: 'MARK_NOTIFICATION_READ', id }),
  }), [state, refreshCoreStats, refreshBlockedUsers, refreshUserDocuments])

  const value = useMemo(() => ({ state, actions }), [state, actions])

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
}

export function useAdmin() {
  const context = useContext(AdminContext)
  if (!context) {
    throw new Error('useAdmin must be used within an AdminProvider')
  }
  return context
}
