import React, { useState } from 'react'
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react'
import EagleLogo from './EagleLogo'
import { LegalModal } from './LegalModals'

const Login = ({ onLogin, onShowSignup }) => {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [legalModal, setLegalModal] = useState(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!email || !password) {
      setError('தயவுசெய்து மின்னஞ்சல் மற்றும் கடவுச்சொல்லை உள்ளிடவும்')
      return
    }
    if (email.trim().toLowerCase() === 'admin@eagle.com' && password === 'eagle@admin') {
      onLogin({
        id: 'eagle-admin',
        name: 'Eagle Admin',
        email: 'admin@eagle.com',
        role: 'admin',
        token: 'eagle-token'
      })
    } else {
      setError('தவறான மின்னஞ்சல் அல்லது கடவுச்சொல்!')
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      width: '100vw',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#0F172A',
      padding: '24px 16px',
      boxSizing: 'border-box'
    }}>
      {/* Enterprise Authentication Card */}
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
        {/* Brand Header */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: 12 }}>
            <EagleLogo size={54} />
          </div>
          <h1 style={{
            fontSize: '20px',
            fontWeight: 800,
            color: '#0F172A',
            letterSpacing: '-0.3px',
            margin: 0
          }}>
            ஈகிள் சில்வர்ஸ்
          </h1>
          <div style={{
            fontSize: '11px',
            fontWeight: 700,
            color: '#64748B',
            textTransform: 'uppercase',
            letterSpacing: '0.8px',
            marginTop: 4
          }}>
            Eagle Silvers Wholesale ERP • Sivakasi
          </div>
        </div>

        {error && (
          <div className="toast-error" style={{ marginBottom: 16, fontSize: '12.5px', padding: '8px 12px' }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div className="form-group" style={{ marginBottom: 14 }}>
            <label style={{ fontSize: '12px' }}>மின்னஞ்சல் (Email Address)</label>
            <div style={{ position: 'relative' }}>
              <Mail size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              <input
                type="email"
                placeholder="admin@eagle.com"
                value={email}
                onChange={e => { setEmail(e.target.value); setError('') }}
                style={{ paddingLeft: 36, height: '40px', fontSize: '13.5px' }}
                autoComplete="username"
              />
            </div>
          </div>

          {/* Password */}
          <div className="form-group" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '12px' }}>கடவுச்சொல் (Password)</label>
            </div>
            <div style={{ position: 'relative' }}>
              <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={e => { setPassword(e.target.value); setError('') }}
                style={{ paddingLeft: 36, paddingRight: 38, height: '40px', fontSize: '13.5px' }}
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: 4
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            className="btn btn-primary btn-full"
            style={{ height: '42px', fontSize: '14px', fontWeight: 700, marginBottom: 12 }}
          >
            உள்நுழைக (Sign In)
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: 12, fontSize: '12px', color: '#64748B' }}>
          புதிய பயனர் கணக்கு தேவைப்படுகிறதா?{' '}
          <button
            type="button"
            onClick={onShowSignup}
            style={{ background: 'none', border: 'none', color: '#1E40AF', fontWeight: 700, cursor: 'pointer', padding: 0 }}
          >
            பதிவு செய்ய (Register)
          </button>
        </div>
      </div>

      {/* Footer Info & Legal Links (Addressing Items #26 & #27) */}
      <div style={{ marginTop: 24, textAlign: 'center', fontSize: '11px', color: '#64748B' }}>
        <div>8 - வடக்கு ரத வீதி, டவுன் போலீஸ் ஸ்டேஷன் ரோடு, சிவகாசி.</div>
        <div style={{ marginTop: 6, display: 'flex', gap: 10, justifyContent: 'center' }}>
          <button
            onClick={() => setLegalModal('terms')}
            style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', fontSize: '11px', textDecoration: 'underline' }}
          >
            விதிமுறைகள் (Terms)
          </button>
          <span>•</span>
          <button
            onClick={() => setLegalModal('privacy')}
            style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', fontSize: '11px', textDecoration: 'underline' }}
          >
            தனியுரிமைக் கொள்கை (Privacy Policy)
          </button>
        </div>
      </div>

      {legalModal && (
        <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
      )}
    </div>
  )
}

export default Login
