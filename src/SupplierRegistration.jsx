import SupplierDashboard from './SupplierDashboard'
import { useState, useEffect } from 'react'
import { supabase } from './supabase'

export default function SupplierRegistration({ onBack }) {
  const [businessName, setBusinessName] = useState('')
  const [phone, setPhone] = useState('')
  const [serviceArea, setServiceArea] = useState('')
  const [supplier, setSupplier] = useState(null)
  const [userId, setUserId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [showDashboard, setShowDashboard] = useState(false)

  useEffect(() => {
    checkSupplier()
  }, [])

  async function checkSupplier() {
    setLoading(true)
    setError('')

    const { data: auth, error: authError } =
      await supabase.auth.getUser()

    if (authError || !auth.user) {
      setError('Please log in again.')
      setLoading(false)
      return
    }

    setUserId(auth.user.id)

    const { data, error } = await supabase
      .from('suppliers')
      .select('*')
      .eq('user_id', auth.user.id)
      .maybeSingle()

    if (error) {
      setError(error.message)
      setUserId(null)
    } else {
      setSupplier(data)
    }

    setLoading(false)
  }

  async function registerSupplier(e) {
    e.preventDefault()
    setError('')

    if (!businessName.trim() || !serviceArea.trim()) {
      setError('Please complete all fields.')
      return
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError('Enter a valid 10-digit mobile number.')
      return
    }

    if (!userId || saving) return

    setSaving(true)

    const { data, error } = await supabase
      .from('suppliers')
      .insert({
        user_id: userId,
        business_name: businessName.trim(),
        phone: phone,
        service_area: serviceArea.trim(),
        verification_status: 'pending'
      })
      .select()
      .single()

    if (error) {
      setError(error.message)
    } else {
      setSupplier(data)
    }

    setSaving(false)
  }

  if (
  showDashboard &&
  supplier?.verification_status === 'verified'
) {
  return <SupplierDashboard onBack={onBack} />
}
  return (
    <div>
      <div className="back">
        <button onClick={onBack}>‹</button>
        Supplier registration
      </div>

      {loading ? (
        <div className="card">Checking your account...</div>
      ) : supplier ? (
        <div className="card">
          <h2>{supplier.business_name}</h2>
          <p>
            Service area: {supplier.service_area}
          </p>
          <p>
            Status: <b>{supplier.verification_status}</b>
          </p>

          {supplier.verification_status === 'pending' && (
            <p className="mut">
              Your application is awaiting verification.
            </p>
          )}

          {supplier.verification_status === 'verified' && (
  <>
    <p>Your supplier account is verified!</p>

    <button
      className="btn"
      onClick={() => setShowDashboard(true)}
    >
      Open supplier dashboard
    </button>
  </>
)}

          <button className="btn" onClick={checkSupplier}>
            Refresh status
          </button>

          <button className="btn red" onClick={onBack}>
            Back to home
          </button>
        </div>
      ) : (
        <form className="card" onSubmit={registerSupplier}>
          <div className="eyebrow">BookMyTanker Partners</div>
          <h2>Become a supplier</h2>
          <p className="mut">
            Register your business and reach nearby customers.
          </p>

          <label className="cap" htmlFor="businessName">
            Business name
          </label>
          <input
            id="businessName"
            className="input"
            placeholder="Business name"
            value={businessName}
            onChange={e => setBusinessName(e.target.value)}
            required
          />

          <label className="cap" htmlFor="phone">
            Mobile number
          </label>
          <input
            id="phone"
            className="input"
            type="tel"
            placeholder="10-digit mobile number"
            maxLength={10}
            value={phone}
            onChange={e => setPhone(e.target.value)}
            required
          />

          <label className="cap" htmlFor="serviceArea">
            Service area
          </label>
          <input
            id="serviceArea"
            className="input"
            placeholder="e.g. Patancheru"
            value={serviceArea}
            onChange={e => setServiceArea(e.target.value)}
            required
          />

          <p className="mut">
            Your application will be reviewed before
            you can accept bookings.
          </p>

          <button
            className="btn"
            type="submit"
            disabled={saving || !userId}
          >
            {saving ? 'Submitting...' : 'Submit application'}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" style={{ color: 'red' }}>
          {error}
        </p>
      )}
    </div>
  )
}
