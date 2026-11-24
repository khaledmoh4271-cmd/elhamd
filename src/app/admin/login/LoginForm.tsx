'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'

export default function LoginForm() {
  const router = useRouter()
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
        body: JSON.stringify({ password }),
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

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div>
        <label htmlFor="admin-pw" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminPasswordLabel}
        </label>
        <input
          id="admin-pw"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={strings.adminPasswordPlaceholder}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600 text-center">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading || password.length === 0}
        className="w-full bg-blue-600 text-white rounded-lg py-2.5 font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? strings.adminLoggingIn : strings.adminLoginBtn}
      </button>
    </form>
  )
}
