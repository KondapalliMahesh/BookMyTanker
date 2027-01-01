
import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import DeliveryReview from './DeliveryReview'

export default function CustomerBookings({ onBack }) {
  const [bookings, setBookings] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('all')
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)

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
      
      const { data: reviewData, error: reviewError } =
  await supabase
    .from('reviews')
    .select('booking_id, rating, comment')
    .eq('customer_id', auth.user.id)

if (reviewError) throw reviewError

setReviews(reviewData || [])
      setBookings(data || [])
    } catch (err) {
      setBookings([])
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }
  async function cancelBooking(id) {
  if (cancelling) return

  if (!window.confirm('Are you sure you want to cancel this booking?')) {
    return
  }

  setCancelling(true)
  setError('')

  try {
    const { error } = await supabase.rpc(
      'cancel_tanker_booking',
      {
        p_booking_id: id
      }
    )

    if (error) throw error

    await loadBookings()
  } catch (err) {
    setError(err.message)
  } finally {
    setCancelling(false)
  }
}
  const colors = {
  pending: '#d97706',
  accepted: 'green',
  rejected: 'red',
  completed: '#10685f',
  cancelled: '#6b7280'
}
  
  const filteredBookings = bookings.filter(booking =>
  statusFilter === 'all' ||
  booking.status === statusFilter
)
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
        <div className="card">No bookings yet.</div>
      )}

      {filteredBookings.map(booking => (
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
          {booking.status === 'completed' && (
  <DeliveryReview
    bookingId={booking.id}
    review={reviews.find(r => r.booking_id === booking.id)}
    onSubmitted={loadBookings}
  />
)}
          {['pending', 'accepted'].includes(booking.status) && (
  <button
    className="btn red"
    disabled={
      cancelling || loading ||
      new Date(booking.scheduled_at).getTime() <= Date.now()
    }
    onClick={() => cancelBooking(booking.id)}
  >
    {cancelling ? 'Please wait...' : 'Cancel booking'}
  </button>
)}
        </div>
      ))}

      {error && (
        <p role="alert" style={{ color: 'red' }}>{error}</p>
      )}
    </div>
  )
}
