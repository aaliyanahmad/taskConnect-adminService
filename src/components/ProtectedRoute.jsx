import React, { useEffect } from 'react'
import { useAuth } from '../context/AuthProvider'
import { Panel } from './PageCommon'

export function ProtectedRoute({ children }) {
  const { session, loading, error, devAccess } = useAuth()

  useEffect(() => {
    if (!loading && !session && !devAccess) {
      window.location.hash = '#login'
    }
  }, [loading, session, devAccess])

  if (loading) {
    return (
      <div className="login-screen">
        <div className="login-card panel">
          <Panel title="Checking session" subtitle="Please wait while we verify your admin access." />
        </div>
      </div>
    )
  }

  if (!session && !devAccess) {
    return null
  }

  if (error && !devAccess) {
    return (
      <div className="login-screen">
        <div className="login-card panel">
          <Panel title="Access denied" subtitle={error} />
        </div>
      </div>
    )
  }

  return children
}
