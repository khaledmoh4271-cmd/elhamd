'use client'
import { useState, type FormEvent } from 'react'
import { strings } from '@/lib/strings'

export default function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword,     setNewPassword]     = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [errors,       setErrors]       = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [saved,        setSaved]        = useState(false)
  const [loading,      setLoading]      = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrors({})
    setGeneralError('')
    setSaved(false)
    setLoading(true)

    try {
      const res = await fetch('/api/admin/account/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      })

      if (res.ok) {
        setSaved(true)
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        return
      }

      let data: { errors?: Record<string, string>; error?: string } = {}
      try {
        data = (await res.json()) as { errors?: Record<string, string>; error?: string }
      } catch { /* non-JSON */ }

      if (res.status === 400 && data.errors) {
        setErrors(data.errors)
      } else if (res.status === 429) {
        setGeneralError(strings.adminErrPasswordRateLimit)
      } else if (res.status === 401) {
        setGeneralError(strings.adminErrUnauthorized)
      } else if (res.status === 403) {
        setGeneralError(strings.adminErrForbidden)
      } else {
        setGeneralError((data as { error?: string }).error ?? strings.adminErrServer)
      }
    } catch {
      setGeneralError(strings.adminErrServer)
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-left'

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 bg-white rounded-xl shadow-sm p-5"
    >
      {/* Current password */}
      <div>
        <label htmlFor="cp-current" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminCurrentPassword}
        </label>
        <input
          id="cp-current"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className={inputClass}
        />
        {errors.currentPassword && (
          <p className="text-xs text-red-600 mt-1">{errors.currentPassword}</p>
        )}
      </div>

      {/* New password */}
      <div>
        <label htmlFor="cp-new" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminNewPassword}
        </label>
        <input
          id="cp-new"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className={inputClass}
        />
        {errors.newPassword && (
          <p className="text-xs text-red-600 mt-1">{errors.newPassword}</p>
        )}
      </div>

      {/* Confirm new password */}
      <div>
        <label htmlFor="cp-confirm" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminConfirmPassword}
        </label>
        <input
          id="cp-confirm"
          type="password"
          dir="ltr"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className={inputClass}
        />
        {errors.confirmPassword && (
          <p className="text-xs text-red-600 mt-1">{errors.confirmPassword}</p>
        )}
      </div>

      {/* Success banner */}
      {saved && (
        <p role="status" className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">
          {strings.adminPasswordChanged}
        </p>
      )}

      {/* General error */}
      {generalError && (
        <p role="alert" className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
          {generalError}
        </p>
      )}

      {/* Submit */}
      <div className="pt-1">
        <button
          type="submit"
          disabled={loading}
          className="bg-brand-600 hover:bg-brand-700 text-white rounded-lg px-5 py-2.5 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? strings.adminSavingPassword : strings.adminSavePassword}
        </button>
      </div>
    </form>
  )
}
