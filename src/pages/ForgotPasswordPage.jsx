import React, { useState } from 'react'
import { useAuth } from '../context/AuthProvider'

export function ForgotPasswordPage() {
  const { resetPassword, loading, error, clearError } = useAuth()
  const [email, setEmail] = useState('')
  const [success, setSuccess] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setSuccess('')
    const result = await resetPassword(email)
    if (result.ok) {
      setSuccess('Password reset email sent. Check your inbox to continue.')
    }
  }

  return (
    <div className="login-screen">
      <div className="login-card panel">
        <div className="login-brand">
          <img src="/favicon.png" alt="Local Service Admin logo" />
          <div>
            <h1>Reset your password</h1>
            <p>We will email you a secure link to reset your password.</p>
          </div>
        </div>

        <form className="form-card" onSubmit={handleSubmit}>
          <label>Email<input value={email} onChange={(event) => { setEmail(event.target.value); clearError(); }} placeholder="admin@company.com" /></label>
          {error ? <div className="form-error">{error}</div> : null}
          {success ? <div className="form-success">{success}</div> : null}
          <button className="primary-button" type="submit" disabled={loading}>{loading ? 'Sending...' : 'Send reset link'}</button>
        </form>

        <p className="login-hint">
          Remembered your password? <button className="text-button" type="button" onClick={() => { window.location.hash = '#login' }}>Back to login</button>
        </p>
      </div>
    </div>
  )
}
