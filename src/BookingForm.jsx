
import { useState } from 'react'
import { supabase } from './supabase'

const istDate = offset =>
  new Date(Date.now() + (330 + offset * 1440) * 60000)
    .toISOString()
    .slice(0, 10)

export default function BookingForm({ tanker, onClose }) {
  const [date, setDate] = useState(istDate(0))
  const [hour, setHour] = useState('')
  const [address, setAddress] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [bookingId, setBookingId] = useState(null)

  const price = tanker.p[tanker.q]
  const slots = [0, 3, 6, 9, 12, 15, 18, 21]

  function slotTime(h) {
    return `${date}T${String(h).padStart(2, '0')}:00:00+05:30`
  }

  async function submitBooking(e) {
    e.preventDefault()
    setError('')

    if (hour === '' || address.trim().length < 5) {
      setError('Select a time slot and enter your delivery address.')
      return
    }

    if (saving) return
    setSaving(true)

    try {
      const scheduledAt = new Date(slotTime(hour)).toISOString()

      const { data, error } = await supabase.rpc(
        'create_tanker_booking',
        {
          p_tanker_id: tanker.id,
          p_delivery_address: address.trim(),
          p_scheduled_at: scheduledAt,
          p_expected_price: price
        }
      )

      if (error) throw error

      setBookingId(data)
    } catch (err) {
      setError(
        err.code === '23505'
          ? 'This slot is already booked. Choose another slot.'
          : err.message
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sheet">
      <div>
        {bookingId ? (
          <>
            <div className="ok">
              <h2>Booking requested!</h2>
              <p>Your booking is awaiting supplier approval.</p>
              <p>Status: Pending</p>
            </div>

            <button className="btn" onClick={onClose}>
              Done
            </button>
          </>
        ) : (
          <form onSubmit={submitBooking}>
            <h2>{tanker.n}</h2>

            <p>{tanker.q.toLocaleString('en-IN')} litres</p>
            <p>Price: ₹{price}</p>

            <div className="cap">Delivery date</div>

            <select
              className="input"
              value={date}
              onChange={e => {
                setDate(e.target.value)
                setHour('')
              }}
            >
              <option value={istDate(0)}>Today</option>
              <option value={istDate(1)}>Tomorrow</option>
            </select>

            <div className="cap">Delivery slot (IST)</div>

            <div className="grid">
              {slots.map(h => (
                <button
                  key={h}
                  type="button"
                  className={'pill' + (hour === String(h) ? ' on' : '')}
                  disabled={new Date(slotTime(h)).getTime() <= Date.now()}
                  onClick={() => setHour(String(h))}
                >
                  {String(h).padStart(2, '0')}:00 – {String(h + 3).padStart(2, '0')}:00
                </button>
              ))}
            </div>

            <div className="cap">Delivery address</div>

            <textarea
              className="input"
              placeholder="House number, street, area and landmark"
              value={address}
              maxLength={500}
              onChange={e => setAddress(e.target.value)}
              required
            />

            <div className="card" style={{ marginTop: 16 }}>
              <h2>Total: ₹{price}</h2>
              <p className="mut">
                Test booking — no payment required.
              </p>
            </div>

            {error && (
              <p role="alert" style={{ color: 'red' }}>
                {error}
              </p>
            )}

            <button
              className="btn"
              type="submit"
              disabled={saving}
            >
              {saving ? 'Submitting...' : 'Request booking'}
            </button>

            <button
              className="btn red"
              type="button"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
