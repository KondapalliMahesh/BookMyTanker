
import { useState, useEffect } from 'react'
import { supabase } from './supabase'

export default function AdminOverview({ onBack }) {
  const [stats, setStats] = useState(null)
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    loadOverview()
  }, [])

  async function loadOverview() {
    setLoading(true)
    setError('')

    try {
      const [statsResult, bookingsResult] = await Promise.all([
        supabase.rpc('admin_marketplace_stats'),
        supabase.rpc('admin_recent_bookings')
      ])

      if (statsResult.error) throw statsResult.error
      if (bookingsResult.error) throw bookingsResult.error

      setStats(statsResult.data)
      setBookings(bookingsResult.data || [])
    } catch (err) {
      setStats(null)
      setBookings([])
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const filteredBookings = bookings.filter(b =>
    filter === 'all' || b.status === filter
  )

  return (
    <div>
      <div className="back">
        <button onClick={onBack}>‹</button>
        Marketplace overview
      </div>

      <button
        className="btn"
        disabled={loading}
        onClick={loadOverview}
      >
        Refresh overview
      </button>

      {loading && <p>Loading marketplace data...</p>}

      {stats && (
        <div className="grid" style={{ marginTop: 16 }}>
          {[
            ['Registered users', stats.total_users],
            ['Total suppliers', stats.total_suppliers],
            ['Verified suppliers', stats.verified_suppliers],
            ['Total tankers', stats.total_tankers],
            ['Total bookings', stats.total_bookings],
            ['Pending bookings', stats.pending_bookings],
            ['Completed bookings', stats.completed_bookings],
            [
              'Completed order value',
              '₹' + Number(stats.completed_order_value)
                .toLocaleString('en-IN')
            ]
          ].map(([label, value]) => (
            <div className="card" key={label}>
              <div className="mut">{label}</div>
              <h2 style={{ marginTop: 8 }}>{value}</h2>
            </div>
          ))}
        </div>
      )}

      <h2>Recent bookings</h2>

      <div className="cap">Filter by status</div>

      <select
        className="input"
        value={filter}
        onChange={e => setFilter(e.target.value)}
      >
        <option value="all">All bookings</option>
        <option value="pending">Pending</option>
        <option value="accepted">Accepted</option>
        <option value="rejected">Rejected</option>
        <option value="completed">Completed</option>
        <option value="cancelled">Cancelled</option>
      </select>

      {!loading && !error && filteredBookings.length === 0 && (
        <div className="card">No matching bookings.</div>
      )}

      {filteredBookings.map(booking => (
        <div
          className="card"
          key={booking.id}
          style={{ marginTop: 16 }}
        >
          <h2>₹{booking.total_amount}</h2>

          <p>Supplier: {booking.supplier_name || 'Unavailable'}</p>

          <p>
            Delivery: {
              new Date(booking.scheduled_at).toLocaleString(
                'en-IN',
                { timeZone: 'Asia/Kolkata' }
              )
            }
          </p>

          <p>
            <b>Status:</b> {booking.status}
          </p>
        </div>
      ))}

      {error && (
        <p role="alert" style={{ color: 'red' }}>{error}</p>
      )}
    </div>
  )
}
