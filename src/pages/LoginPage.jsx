import React, { useState } from 'react'
import { useAuth } from '../context/AuthProvider'

export function LoginPage() {
  const { signIn, loading, error, clearError, enableDevAccess, devAccessAvailable } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [localError, setLocalError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setLocalError('')

    if (!email || !password) {
      setLocalError('Please enter both email and password.')
      return
    }

    const result = await signIn(email, password)
    if (result.ok) {
      window.location.hash = '#dashboard'
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card panel">
        <div className="login-brand">
          <img src="/favicon.png" alt="Local Service Admin logo" />
          <div>
            <h1>Login to Dashboard</h1>
            <p>Enter your credentials to access the admin panel.</p>
          </div>
        </div>

        <form className="form-card" onSubmit={handleSubmit}>
          <label>Email<input value={email} onChange={(event) => { setEmail(event.target.value); clearError(); setLocalError('') }} placeholder="admin@company.com" /></label>
          <label>Password<input type="password" value={password} onChange={(event) => { setPassword(event.target.value); clearError(); setLocalError('') }} placeholder="••••••••" /></label>
          {localError ? <div className="form-error">{localError}</div> : null}
          {error ? <div className="form-error">{error}</div> : null}
          <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Sign in'}</button>
        </form>

        <p className="login-hint">
          <button className="text-button" type="button" onClick={() => { window.location.hash = '#forgot-password' }}>Forgot password?</button>
        </p>

        {devAccessAvailable ? (
          <p className="login-hint">
            <button
              className="text-button"
              type="button"
              onClick={() => {
                const result = enableDevAccess()
                if (result.ok) {
                  window.location.hash = '#dashboard'
                } else if (result.error) {
                  setLocalError(result.error)
                }
              }}
            >
              Continue without login (dev only)
            </button>
          </p>
        ) : null}
      </div>
    </div>
  )
}