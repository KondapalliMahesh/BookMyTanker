import SupplierBookings from './SupplierBookings'
import { useState, useEffect } from 'react'
import { supabase } from './supabase'

export default function SupplierDashboard({ onBack }) {
  const [supplier, setSupplier] = useState(null)
  const [tankers, setTankers] = useState([])
  const [capacity, setCapacity] = useState('')
  const [price, setPrice] = useState('')
  const [area, setArea] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [dispatchLocation, setDispatchLocation] = useState(null)
const [locating, setLocating] = useState(false)
const [showBookings, setShowBookings] = useState(false)

  useEffect(() => {
    loadDashboard()
  }, [])

  async function loadDashboard() {
    setLoading(true)
    setError('')

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser()

      if (authError || !auth.user) {
        throw new Error('Please log in again.')
      }

      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .eq('user_id', auth.user.id)
        .maybeSingle()

      if (error) throw error

      if (!data || data.verification_status !== 'verified') {
        setSupplier(null)
        throw new Error('Only verified suppliers can access this dashboard.')
      }

      setSupplier(data)
      setArea(data.service_area || '')

      await loadTankers(data.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadTankers(supplierId) {
    const { data, error } = await supabase
      .from('tankers')
      .select('*')
      .eq('supplier_id', supplierId)
      .order('created_at', { ascending: false })

    if (error) throw error

    setTankers(data || [])
  }
  function getTankerLocation() {
  setError('')

  if (!navigator.geolocation) {
    setError('Location is not supported.')
    return
  }

  setLocating(true)

  navigator.geolocation.getCurrentPosition(
    position => {
      setDispatchLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      })
      setLocating(false)
    },
    () => {
      setError('Unable to get location. Check location permissions.')
      setLocating(false)
    },
    {
      enableHighAccuracy: true,
      timeout: 15000
    }
  )
}
  function editTanker(tanker) {
  setEditingId(tanker.id)
  setCapacity(String(tanker.capacity_liters))
  setPrice(String(tanker.price))
  setArea(tanker.service_area)
  setDispatchLocation(
  tanker.latitude !== null && tanker.longitude !== null
    ? {
        latitude: tanker.latitude,
        longitude: tanker.longitude
      }
    : null
)
  setError('')
  setMessage('')
  window.scrollTo({ top: 0, behavior: 'smooth' })
}
  async function addTanker(e) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!supplier || saving) return

    const liters = Number(capacity)
    const amount = Number(price)

    if (
      !Number.isInteger(liters) ||
      liters <= 0 ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !area.trim()
    ) {
      setError('Please enter valid tanker details.')
      return
    }
    
    if (!dispatchLocation) {
  setError('Please select the tanker dispatch location.')
  return
}
    setSaving(true)

    try {
      const details = {
  capacity_liters: liters,
  price: amount,
  service_area: area.trim(),
  latitude: dispatchLocation.latitude,
  longitude: dispatchLocation.longitude
}

const { error } = editingId
  ? await supabase
      .from('tankers')
      .update(details)
      .eq('id', editingId)
      .eq('supplier_id', supplier.id)
      .select('id')
      .single()
  : await supabase
      .from('tankers')
      .insert({
        ...details,
        supplier_id: supplier.id,
        is_active: true
      })

      if (error) throw error

      setCapacity('')
      setPrice('')
      setMessage(
  editingId
    ? 'Tanker updated successfully!'
    : 'Tanker added successfully!'
)
setEditingId(null)
setDispatchLocation(null)

      await loadTankers(supplier.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function toggleAvailability(tanker) {
    if (!supplier || saving) return

    setError('')
    setMessage('')
    setSaving(true)

    try {
      const { error } = await supabase
        .from('tankers')
        .update({
          is_active: !tanker.is_active
        })
        .eq('id', tanker.id)
        .eq('supplier_id', supplier.id)
        .select('id')
        .single()

      if (error) throw error

      await loadTankers(supplier.id)
      setMessage('Availability updated successfully!')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }
  
  if (showBookings && supplier) {
  return (
    <SupplierBookings
      supplierId={supplier.id}
      onBack={() => setShowBookings(false)}
    />
  )
}
  return (
    <div>
      <div className="back">
        <button onClick={onBack}>‹</button>
        Supplier dashboard
      </div>

      {loading && (
        <div className="card">Loading dashboard...</div>
      )}

      {!loading && supplier && (
        <>
          <div className="card">
            <div className="eyebrow">
              BookMyTanker Partners
            </div>

            <h2>{supplier.business_name}</h2>

            <p style={{ color: 'green' }}>
              ✓ Verified supplier
            </p>

            <p>Total tankers: {tankers.length}</p>
            <button
  className="btn"
  onClick={() => setShowBookings(true)}
>
  View booking requests
</button>

            <p>
              Available tankers:{' '}
              {tankers.filter(t => t.is_active).length}
            </p>
          </div>

          <form className="card" onSubmit={addTanker}>
            <h2>{editingId ? 'Edit tanker' : 'Add a tanker'}</h2>

            <label className="cap">
              Capacity in litres
            </label>

            <input
              className="input"
              type="number"
              placeholder="e.g. 5000"
              min="1"
              step="1"
              value={capacity}
              onChange={e => setCapacity(e.target.value)}
              required
            />

            <label className="cap">
              Price in rupees
            </label>

            <input
              className="input"
              type="number"
              placeholder="e.g. 800"
              min="1"
              step="0.01"
              value={price}
              onChange={e => setPrice(e.target.value)}
              required
            />

            <label className="cap">
              Service area
            </label>

            <input
              className="input"
              placeholder="e.g. Patancheru"
              value={area}
              onChange={e => setArea(e.target.value)}
              required
            />
            
            <button
  className="btn"
  type="button"
  disabled={locating || saving}
  onClick={getTankerLocation}
>
  {locating ? 'Detecting location...' : 'Use my location'}
</button>

{dispatchLocation && (
  <p style={{ color: 'green' }}>
    Dispatch location captured successfully!
  </p>
)}
            <button
              className="btn"
              type="submit"
              disabled={saving || locating}
            >
              {saving
  ? 'Please wait...'
  : editingId
    ? 'Save changes'
    : 'Add tanker'}
            </button>
          </form>

          <h2>My tankers</h2>

          {tankers.length === 0 && (
            <div className="card">
              No tankers added yet.
            </div>
          )}

          {tankers.map(tanker => (
            <div className="card" key={tanker.id}>
              <h2>
                {tanker.capacity_liters.toLocaleString('en-IN')} litres
              </h2>

              <p>Price: ₹{tanker.price}</p>
              <p>Area: {tanker.service_area}</p>

              <p style={{
                color: tanker.is_active ? 'green' : 'red'
              }}>
                {tanker.is_active ? 'Available' : 'Unavailable'}
              </p>

              <button
                className="btn"
                disabled={saving}
                onClick={() => toggleAvailability(tanker)}
              >
                {tanker.is_active
                  ? 'Set unavailable'
                  : 'Set available'}
              </button>
              <button
  className="btn"
  disabled={saving || locating}
  onClick={() => editTanker(tanker)}
>
  Edit tanker
</button>
            </div>
          ))}
        </>
      )}

      {error && (
        <p role="alert" style={{ color: 'red' }}>
          {error}
        </p>
      )}

      {message && (
        <p role="status" style={{ color: 'green' }}>
          {message}
        </p>
      )}

      <button className="btn red" onClick={onBack}>
        Back to customer dashboard
      </button>
    </div>
  )
}
