import React, { useState } from 'react'
import EagleLogo from './EagleLogo'

const Signup = ({ onBack, onSignupSuccess }) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setSuccess(true)
    setTimeout(() => {
      onSignupSuccess()
    }, 1200)
  }

  return (
    <div style={{
      minHeight: '100vh',
      width: '100vw',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0F172A',
      padding: '24px 16px',
      boxSizing: 'border-box'
    }}>
      <div style={{
        width: '100%',
        maxWidth: '400px',
        background: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid #E2E8F0',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)',
        padding: '36px 28px',
        boxSizing: 'border-box'
      }}>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: 10 }}>
            <EagleLogo size={50} />
          </div>
          <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            புதிய கணக்கு பதிவு
          </h2>
          <p style={{ fontSize: '11px', color: '#64748B', marginTop: 4 }}>
            Eagle Silvers Wholesale ERP
          </p>
        </div>

        {success ? (
          <div className="toast-success" style={{ justifyContent: 'center', marginBottom: 16 }}>
            கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது!
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group" style={{ marginBottom: 12 }}>
              <label>பெயர் (Full Name)</label>
              <input
                placeholder="உங்கள் பெயர்"
                value={name}
                onChange={e => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 12 }}>
              <label>மின்னஞ்சல் (Email Address)</label>
              <input
                type="email"
                placeholder="user@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group" style={{ marginBottom: 20 }}>
              <label>கடவுச்சொல் (Password)</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full" style={{ height: '40px', marginBottom: 10 }}>
              பதிவு செய் (Register)
            </button>
            <button type="button" className="btn btn-ghost btn-full" onClick={onBack} style={{ height: '40px' }}>
              பின்செல் (Back to Login)
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

export default Signup
