
import { useState, useEffect } from 'react'
import { supabase } from './supabase'

export default function SupplierBookings({ supplierId, onBack }) {
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    loadBookings()
  }, [supplierId])

  async function loadBookings() {
    setLoading(true)
    setError('')

    try {
      const { data: tankers, error: tankerError } =
        await supabase
          .from('tankers')
          .select('id')
          .eq('supplier_id', supplierId)

      if (tankerError) throw tankerError

      const tankerIds = tankers.map(t => t.id)

      if (tankerIds.length === 0) {
        setBookings([])
        return
      }

      const { data, error } = await supabase
        .from('bookings')
        .select('id, tanker_id, delivery_address, scheduled_at, status, total_amount')
        .in('tanker_id', tankerIds)
        .order('scheduled_at', { ascending: true })

      if (error) throw error

      setBookings(data || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function respondToBooking(id, status) {
    if (saving) return

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const { error } = await supabase.rpc(
        'respond_to_booking',
        {
          p_booking_id: id,
          p_status: status
        }
      )

      if (error) throw error

      setMessage(`Booking ${status} successfully!`)
      await loadBookings()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }
  
  const filteredBookings = bookings.filter(booking =>
  statusFilter === 'all' ||
  booking.status === statusFilter
)
  return (
    <div>
      <div className="back">
        <button onClick={onBack}>‹</button>
        Booking requests
      </div>

      <div className="card">
        <h2>Total bookings: {bookings.length}</h2>

        <p>
          Pending requests: {
            bookings.filter(b => b.status === 'pending').length
          }
        </p>

        <button
          className="btn"
          disabled={loading || saving}
          onClick={loadBookings}
        >
          Refresh bookings
        </button>
      </div>
      
      <div className="cap">Filter by status</div>

<select
  className="input"
  value={statusFilter}
  onChange={e => setStatusFilter(e.target.value)}
  style={{ marginBottom: 16 }}
>
  <option value="all">All bookings</option>
  <option value="pending">Pending</option>
  <option value="accepted">Accepted</option>
  <option value="rejected">Rejected</option>
  <option value="completed">Completed</option>
  <option value="cancelled">Cancelled</option>
</select>

{!loading && !error &&
  bookings.length > 0 &&
  filteredBookings.length === 0 && (
    <div className="card">No matching bookings.</div>
)}
      {loading && <p>Loading bookings...</p>}

      {!loading && !error && bookings.length === 0 && (
        <div className="card">No bookings received yet.</div>
      )}

      {filteredBookings.map(booking => (
        <div className="card" key={booking.id}>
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

          <p>
            <b>Status: </b>
            {booking.status.toUpperCase()}
          </p>

          {booking.status === 'pending' && (
            <>
              <button
                className="btn"
                disabled={saving || loading ||
                  new Date(booking.scheduled_at).getTime() <= Date.now()}
                onClick={() =>
                  respondToBooking(booking.id, 'accepted')
                }
              >
                Accept booking
              </button>

              <button
                className="btn red"
                disabled={saving || loading}
                onClick={() =>
                  respondToBooking(booking.id, 'rejected')
                }
              >
                Reject booking
              </button>
            </>
          )}
          {booking.status === 'accepted' && (
  <button
    className="btn"
    disabled={
      saving || loading ||
      new Date(booking.scheduled_at).getTime() > Date.now()
    }
    onClick={() =>
      respondToBooking(booking.id, 'completed')
    }
  >
    Mark as delivered
  </button>
)}
        </div>
      ))}

      {error && (
        <p role="alert" style={{ color: 'red' }}>{error}</p>
      )}

      {message && (
        <p role="status" style={{ color: 'green' }}>{message}</p>
      )}

      <button className="btn red" onClick={onBack}>
        Back to supplier dashboard
      </button>
    </div>
  )
}
