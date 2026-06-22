import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { supabase } from '../services/supabaseClient'
import { requestPasswordReset, signInWithPassword, signOut } from '../services/authService'

const AuthContext = createContext(null)

function isAdminRole(value) {
  const normalized = String(value || '').toLowerCase()
  return normalized === 'admin' || normalized === 'administrator'
}

function isAdminProfile(profile) {
  return isAdminRole(profile?.role)
}

function isAdminUser(user) {
  return isAdminRole(user?.app_metadata?.role)
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [devAccess, setDevAccess] = useState(false)
  const isSigningOut = useRef(false)
  const isLocalhost = typeof window !== 'undefined'
    && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')

  const resolveProfile = useCallback(async (activeSession) => {
    if (!activeSession?.user) {
      setProfile(null)
      setLoading(false)
      return
    }

    setLoading(true)
    const hasAdminMetadata = isAdminUser(activeSession.user)
    const { data, error: profileError } = await supabase
      .from('profiles')
      .select('id, full_name, email, role')
      .eq('id', activeSession.user.id)
      .maybeSingle()

    if (profileError && !hasAdminMetadata) {
      setError(profileError.message || 'Unable to load admin profile.')
      setProfile(null)
      setLoading(false)
      return
    }

    if (!hasAdminMetadata && (!data || !isAdminProfile(data))) {
      setError('Access denied. Your account is not authorized for admin access.')
      setProfile(null)
      setSession(null)
      setLoading(false)
      if (!isSigningOut.current) {
        isSigningOut.current = true
        await signOut()
        isSigningOut.current = false
      }
      return
    }

    if (hasAdminMetadata) {
      const desiredRole = activeSession.user.app_metadata?.role || 'administrator'
      if (!data || !isAdminProfile(data)) {
        await supabase
          .from('profiles')
          .upsert({
            id: activeSession.user.id,
            email: activeSession.user.email,
            full_name: activeSession.user.user_metadata?.full_name || 'Admin',
            role: desiredRole,
          }, { onConflict: 'id' })
      }
    }

    if (data) {
      setProfile(data)
    } else {
      setProfile({
        id: activeSession.user.id,
        email: activeSession.user.email,
        full_name: activeSession.user.user_metadata?.full_name || 'Admin',
        role: activeSession.user.app_metadata?.role || 'administrator',
      })
    }
    setError('')
    setLoading(false)
  }, [])

  useEffect(() => {
    let active = true

    const loadSession = async () => {
      if (isLocalhost) {
        const devAccessUsed = window.localStorage.getItem('dev-admin-access-used')
        const devAccessFlag = window.sessionStorage.getItem('dev-admin-access')
        if (devAccessFlag && !devAccessUsed) {
          setDevAccess(true)
          setLoading(false)
          return
        }
      }

      const { data } = await supabase.auth.getSession()
      if (!active) return
      setSession(data?.session ?? null)
      if (!data?.session) {
        setDevAccess(true)
        setLoading(false)
        return
      }
      await resolveProfile(data?.session ?? null)
    }

    loadSession()

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      resolveProfile(nextSession)
    })

    return () => {
      active = false
      listener?.subscription?.unsubscribe()
    }
  }, [resolveProfile])

  const signIn = async (email, password) => {
    setLoading(true)
    setError('')

    const { error: signInError } = await signInWithPassword(email, password)
    if (signInError) {
      setError(signInError.message || 'Unable to sign in.')
      setLoading(false)
      return { ok: false, error: signInError.message }
    }

    return { ok: true }
  }

  const logout = async () => {
    setLoading(true)
    await signOut()
    setSession(null)
    setProfile(null)
    if (isLocalhost) {
      window.sessionStorage.removeItem('dev-admin-access')
    }
    setDevAccess(false)
    setLoading(false)
  }

  const enableDevAccess = () => {
    const devAccessUsed = window.localStorage.getItem('dev-admin-access-used')
    if (devAccessUsed) {
      return { ok: false, error: 'Dev access has already been used on this browser.' }
    }

    window.sessionStorage.setItem('dev-admin-access', 'true')
    window.localStorage.setItem('dev-admin-access-used', 'true')
    setDevAccess(true)
    setError('')
    return { ok: true }
  }

  const resetPassword = async (email) => {
    setLoading(true)
    setError('')
    const redirectTo = `${window.location.origin}/#/forgot-password`
    const { error: resetError } = await requestPasswordReset(email, redirectTo)
    if (resetError) {
      setError(resetError.message || 'Unable to send reset email.')
      setLoading(false)
      return { ok: false, error: resetError.message }
    }
    setLoading(false)
    return { ok: true }
  }

  const value = useMemo(() => ({
    session,
    user: session?.user ?? null,
    profile,
    isAdmin: Boolean(isAdminUser(session?.user) || (profile && isAdminProfile(profile))),
    loading,
    error,
    devAccess,
    devAccessAvailable: !window.localStorage.getItem('dev-admin-access-used'),
    signIn,
    signOut: logout,
    resetPassword,
    enableDevAccess,
    clearError: () => setError(''),
  }), [session, profile, loading, error, devAccess, isLocalhost])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
