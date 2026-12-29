
import { useState, useEffect } from 'react'
import { supabase } from './supabase'

export default function CustomerBookings({ onBack }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadBookings()
  }, [])

  async function loadBookings() {
    setLoading(true)
    setError('')

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser()

      if (authError || !auth.user) {
        throw new Error('Please log in again.')
      }

      const { data, error } = await supabase
        .from('bookings')
        .select('id, delivery_address, scheduled_at, status, total_amount, created_at')
        .eq('customer_id', auth.user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      setBookings(data || [])
    } catch (err) {
      setBookings([])
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const colors = {
    pending: '#d97706',
    accepted: 'green',
    rejected: 'red',
    completed: '#10685f'
  }

  return (
    <div>
      <div className="back">
        <button onClick={onBack}>‹</button>
        My bookings
      </div>

      <button
        className="btn"
        disabled={loading}
        onClick={loadBookings}
      >
        Refresh bookings
      </button>

      {loading && <p>Loading bookings...</p>}

      {!loading && !error && bookings.length === 0 && (
        <div className="card">No bookings yet.</div>
      )}

      {bookings.map(booking => (
        <div className="card" key={booking.id}
          style={{ marginTop: 16 }}>

          <h2>₹{booking.total_amount}</h2>

          <p><b>Delivery address:</b></p>
          <p>{booking.delivery_address}</p>

          <p><b>Delivery slot starts:</b></p>
          <p>
            {new Date(booking.scheduled_at).toLocaleString(
              'en-IN',
              { timeZone: 'Asia/Kolkata' }
            )}
          </p>

          <p style={{
            color: colors[booking.status] || '#333'
          }}>
            <b>{booking.status.toUpperCase()}</b>
          </p>
        </div>
      ))}

      {error && (
        <p role="alert" style={{ color: 'red' }}>{error}</p>
      )}
    </div>
  )
}
