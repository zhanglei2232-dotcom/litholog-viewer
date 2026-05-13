import { useMemo, useState } from 'react'
import { useI18n } from '../i18n.js'
import TechBackground from './TechBackground.jsx'

function Field({ label, children }) {
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <span style={{ fontSize: 12, color: '#94a3b8' }}>{label}</span>
      {children}
    </label>
  )
}

export default function LoginPage({ onLogin, theme }) {
  const { t, lang, toggleLang } = useI18n()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const demo = useMemo(() => ({ username: 'admin', password: '123456' }), [])

  async function submit(e) {
    e?.preventDefault?.()
    if (submitting) return

    const u = username.trim()
    const p = password

    if (!u || !p) {
      setError(t('loginRequired'))
      return
    }

    setSubmitting(true)
    setError('')

    // UI 演示：使用固定演示账号
    await new Promise(r => setTimeout(r, 250))
    const ok = u === demo.username && p === demo.password

    if (!ok) {
      setSubmitting(false)
      setError(t('loginInvalid'))
      return
    }

    onLogin?.({ username: u, rememberMe })
  }

  return (
    <div style={{
      minHeight: '100svh',
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(1200px 800px at 15% 10%, rgba(59,130,246,0.18), transparent 55%), radial-gradient(900px 600px at 85% 30%, rgba(170,59,255,0.18), transparent 55%), #0f1117',
      color: '#e2e8f0',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      padding: 24,
      boxSizing: 'border-box',
      position: 'relative',
    }}>
      <TechBackground />
      <div style={{
        position: 'fixed',
        top: 16,
        right: 16,
        display: 'flex',
        gap: 10,
        alignItems: 'center',
      }}>
        <button
          onClick={toggleLang}
          style={{
            padding: '6px 12px',
            fontSize: '12px',
            background: '#161b27',
            border: '1px solid #2d3748',
            borderRadius: '10px',
            color: '#94a3b8',
            cursor: 'pointer',
          }}
        >
          {lang === 'zh' ? 'EN' : '中文'}
        </button>
      </div>

      <div style={{
        width: 'min(420px, 100%)',
        borderRadius: 14,
        border: '1px solid rgba(45,55,72,0.9)',
        background: 'rgba(22,27,39,0.92)',
        boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
        overflow: 'hidden',
        position: 'relative',
        zIndex: 1,
      }}>
        <div style={{ padding: 20, borderBottom: '1px solid rgba(45,55,72,0.9)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img
              src="./vertechs-logo-clean.png"
              alt="VerTechs"
              style={{ height: 64, width: 'auto', objectFit: 'contain', display: 'block', flexShrink: 0 }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, alignItems: 'flex-end' }}>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', letterSpacing: '0.05em', textAlign: 'right' }}>
                {t('loginTitle')}
              </div>
            </div>
          </div>
        </div>

        <form onSubmit={submit} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Field label={t('loginUsername')}>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              placeholder={t('loginUsernamePlaceholder')}
              style={{
                height: 40,
                borderRadius: 10,
                border: '1px solid #2d3748',
                background: '#0f1117',
                color: '#e2e8f0',
                padding: '0 12px',
                outline: 'none',
              }}
            />
          </Field>

          <Field label={t('loginPassword')}>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              type="password"
              placeholder={t('loginPasswordPlaceholder')}
              style={{
                height: 40,
                borderRadius: 10,
                border: '1px solid #2d3748',
                background: '#0f1117',
                color: '#e2e8f0',
                padding: '0 12px',
                outline: 'none',
              }}
            />
          </Field>

          <label style={{ display: 'flex', alignItems: 'center', gap: 10, userSelect: 'none' }}>
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ width: 16, height: 16 }}
            />
            <span style={{ fontSize: 12, color: '#94a3b8' }}>{t('loginRemember')}</span>
          </label>

          {error ? (
            <div style={{
              fontSize: 12,
              color: '#fecaca',
              background: 'rgba(239,68,68,0.10)',
              border: '1px solid rgba(239,68,68,0.35)',
              borderRadius: 10,
              padding: '10px 12px',
            }}>
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            style={{
              height: 42,
              borderRadius: 10,
              border: '1px solid rgba(59,130,246,0.35)',
              background: submitting ? 'rgba(59,130,246,0.35)' : 'rgba(59,130,246,0.18)',
              color: '#e2e8f0',
              fontWeight: 700,
              cursor: submitting ? 'not-allowed' : 'pointer',
              transition: 'background 150ms ease, transform 150ms ease',
            }}
          >
            {submitting ? t('loginSigningIn') : t('loginSignIn')}
          </button>

          <div style={{
            marginTop: 2,
            fontSize: 12,
            color: '#64748b',
            borderTop: '1px dashed rgba(45,55,72,0.9)',
            paddingTop: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}>
            <div style={{ color: '#94a3b8' }}>{t('loginDemo')}</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <span style={{
                fontFamily: 'ui-monospace, Consolas, monospace',
                background: 'rgba(148,163,184,0.08)',
                border: '1px solid rgba(148,163,184,0.18)',
                padding: '4px 8px',
                borderRadius: 8,
              }}>
                {t('loginDemoUser')}: {demo.username}
              </span>
              <span style={{
                fontFamily: 'ui-monospace, Consolas, monospace',
                background: 'rgba(148,163,184,0.08)',
                border: '1px solid rgba(148,163,184,0.18)',
                padding: '4px 8px',
                borderRadius: 8,
              }}>
                {t('loginDemoPass')}: {demo.password}
              </span>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
