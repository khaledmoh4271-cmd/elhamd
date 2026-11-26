'use client'
import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { strings } from '@/lib/strings'
import type { SiteSettingsData } from '@/lib/site-settings'

interface Props {
  initial: SiteSettingsData
}

export default function SiteSettingsForm({ initial }: Props) {
  const router = useRouter()

  const [name, setName]                       = useState(initial.name)
  const [phone, setPhone]                     = useState(initial.phone)
  const [whatsapp, setWhatsapp]               = useState(initial.whatsapp)
  const [whatsappDisplay, setWhatsappDisplay] = useState(initial.whatsappDisplay)
  const [address, setAddress]                 = useState(initial.address)
  const [workingHours, setWorkingHours]       = useState(initial.workingHours)

  const [errors, setErrors]           = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [saved, setSaved]             = useState(false)
  const [loading, setLoading]         = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrors({})
    setGeneralError('')
    setSaved(false)
    setLoading(true)

    try {
      const res = await fetch('/api/admin/site', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          whatsapp,
          whatsappDisplay,
          address,
          workingHours,
        }),
      })

      if (res.ok) {
        setSaved(true)
        router.refresh()
        return
      }

      let data: { errors?: Record<string, string>; error?: string } = {}
      try {
        data = (await res.json()) as { errors?: Record<string, string>; error?: string }
      } catch {
        /* non-JSON error body */
      }

      if (res.status === 400 && data.errors) {
        setErrors(data.errors)
      } else if (res.status === 401) {
        setGeneralError(strings.adminErrUnauthorized)
      } else if (res.status === 403) {
        setGeneralError(strings.adminErrForbidden)
      } else {
        setGeneralError(data.error ?? strings.adminErrServer)
      }
    } catch {
      setGeneralError(strings.adminErrServer)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5 bg-white rounded-xl shadow-sm p-5"
    >
      {/* Site name */}
      <div>
        <label htmlFor="ss-name" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminSiteFieldName}
        </label>
        <input
          id="ss-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          placeholder={strings.adminSiteFieldNamePlaceholder}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
      </div>

      {/* Phone */}
      <div>
        <label htmlFor="ss-phone" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminSiteFieldPhone}
        </label>
        <input
          id="ss-phone"
          type="text"
          inputMode="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          maxLength={20}
          placeholder={strings.adminSiteFieldPhonePlaceholder}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-left"
        />
        <p className="text-xs text-gray-500 mt-1">{strings.adminSiteFieldPhoneHint}</p>
        {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
      </div>

      {/* WhatsApp link number + display number (two columns) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="ss-whatsapp" className="block text-sm font-medium text-gray-700 mb-1">
            {strings.adminSiteFieldWhatsapp}
          </label>
          <input
            id="ss-whatsapp"
            type="text"
            inputMode="tel"
            dir="ltr"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            maxLength={20}
            placeholder={strings.adminSiteFieldWhatsappPlaceholder}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-left"
          />
          <p className="text-xs text-gray-500 mt-1">{strings.adminSiteFieldWhatsappHint}</p>
          {errors.whatsapp && (
            <p className="text-xs text-red-600 mt-1">{errors.whatsapp}</p>
          )}
        </div>

        <div>
          <label htmlFor="ss-whatsapp-display" className="block text-sm font-medium text-gray-700 mb-1">
            {strings.adminSiteFieldWhatsappDisplay}
          </label>
          <input
            id="ss-whatsapp-display"
            type="text"
            inputMode="tel"
            dir="ltr"
            value={whatsappDisplay}
            onChange={(e) => setWhatsappDisplay(e.target.value)}
            maxLength={20}
            placeholder={strings.adminSiteFieldWhatsappDisplayPlaceholder}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 text-left"
          />
          <p className="text-xs text-gray-500 mt-1">{strings.adminSiteFieldWhatsappDisplayHint}</p>
          {errors.whatsappDisplay && (
            <p className="text-xs text-red-600 mt-1">{errors.whatsappDisplay}</p>
          )}
        </div>
      </div>

      {/* Address */}
      <div>
        <label htmlFor="ss-address" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminSiteFieldAddress}
        </label>
        <textarea
          id="ss-address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          maxLength={300}
          rows={2}
          placeholder={strings.adminSiteFieldAddressPlaceholder}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        {errors.address && <p className="text-xs text-red-600 mt-1">{errors.address}</p>}
      </div>

      {/* Working hours */}
      <div>
        <label htmlFor="ss-hours" className="block text-sm font-medium text-gray-700 mb-1">
          {strings.adminSiteFieldWorkingHours}
        </label>
        <input
          id="ss-hours"
          type="text"
          value={workingHours}
          onChange={(e) => setWorkingHours(e.target.value)}
          maxLength={100}
          placeholder={strings.adminSiteFieldWorkingHoursPlaceholder}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        {errors.workingHours && (
          <p className="text-xs text-red-600 mt-1">{errors.workingHours}</p>
        )}
      </div>

      {/* Success banner */}
      {saved && (
        <p role="status" className="text-sm text-green-700 bg-green-50 rounded-lg px-3 py-2">
          {strings.adminSiteSaved}
        </p>
      )}

      {/* General error */}
      {generalError && (
        <p role="alert" className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
          {generalError}
        </p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={loading}
          className="bg-brand-600 hover:bg-brand-700 text-white rounded-lg px-5 py-2.5 font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? strings.adminSiteSaving : strings.adminSiteSave}
        </button>
      </div>
    </form>
  )
}
