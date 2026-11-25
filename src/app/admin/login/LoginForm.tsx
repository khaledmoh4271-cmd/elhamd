'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'

export default function LoginForm() {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      if (res.ok) {
        router.replace('/admin/products')
        router.refresh()
      } else {
        const data = (await res.json()) as { error?: string }
        setError(data.error ?? strings.adminLoginWrong)
      }
    } catch {
      setError(strings.adminErrServer)
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500'
     return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="admin-user" className="block text-sm font-medium text-gray-700 mb-1">
          اسم المستخدم
        </label>
        <input
          id="admin-user"
          type="text"
          dir="ltr"
          autoComplete="username"
          required
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label htmlFor="admin-pw" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminPasswordLabel}
        </label>
        <input
          id="admin-pw"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={strings.adminPasswordPlaceholder}
          className={inputClass}
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600 text-center">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || username.length === 0 || password.length === 0}
        className="w-full bg-brand-600 text-white rounded-lg py-2.5 font-medium hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? strings.adminLoggingIn : strings.adminLoginBtn}
      </button>
    </form>
  )
} 