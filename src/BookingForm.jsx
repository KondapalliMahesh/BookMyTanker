
import { useState, useEffect } from 'react'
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
  const [availableSlots, setAvailableSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(true)
  const [slotError, setSlotError] = useState('')
  const [refresh, setRefresh] = useState(0)

  const price = tanker.p[tanker.q]
  const slots = [0, 3, 6, 9, 12, 15, 18, 21]

  function slotTime(h) {
    return `${date}T${String(h).padStart(2, '0')}:00:00+05:30`
  }

  function isAvailable(h) {
    const time = new Date(slotTime(h)).getTime()

    return availableSlots.includes(time) &&
      time > Date.now()
  }

  useEffect(() => {
    let active = true

    async function loadSlots() {
      setLoadingSlots(true)
      setSlotError('')
      setAvailableSlots([])
      setHour('')

      try {
        const { data, error } = await supabase.rpc(
          'get_available_tanker_slots',
          {
            p_tanker_id: tanker.id,
            p_date: date
          }
        )

        if (error) throw error

        if (active) {
          setAvailableSlots(
            (data || []).map(
              s => new Date(s.scheduled_at).getTime()
            )
          )
        }
      } catch (err) {
        if (active) setSlotError(err.message)
      } finally {
        if (active) setLoadingSlots(false)
      }
    }

    loadSlots()

    return () => {
      active = false
    }
  }, [tanker.id, date, refresh])

  async function submitBooking(e) {
    e.preventDefault()
    setError('')

    if (saving || loadingSlots) return

    if (hour === '' || !isAvailable(hour)) {
      setError('Please select an available delivery slot.')
      return
    }

    if (address.trim().length < 5) {
      setError('Please enter a valid delivery address.')
      return
    }

    setSaving(true)

    try {
      const { data, error } = await supabase.rpc(
        'create_tanker_booking',
        {
          p_tanker_id: tanker.id,
          p_delivery_address: address.trim(),
          p_scheduled_at: new Date(slotTime(hour)).toISOString(),
          p_expected_price: price
        }
      )

      if (error) throw error

      setBookingId(data)
    } catch (err) {
      if (err.code === '23505') {
        setError('This slot is already booked. Choose another slot.')
        setRefresh(r => r + 1)
      } else {
        setError(err.message)
      }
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
              disabled={saving}
              onChange={e => {
                setDate(e.target.value)
                setHour('')
                setError('')
              }}
            >
              <option value={istDate(0)}>Today</option>
              <option value={istDate(1)}>Tomorrow</option>
            </select>

            <div className="cap">Delivery slot (IST)</div>

            {loadingSlots && <p>Checking availability...</p>}

            {slotError && (
              <p role="alert" style={{ color: 'red' }}>
                {slotError}
              </p>
            )}

            {!loadingSlots && !slotError &&
              availableSlots.length === 0 && (
                <p>No available delivery slots.</p>
            )}

            <div className="grid">
              {slots.map(h => {
                const available = isAvailable(h)

                return (
                  <button
                    key={h}
                    type="button"
                    className={'pill' +
                      (hour === String(h) ? ' on' : '')}
                    disabled={
                      saving || loadingSlots || !available
                    }
                    style={{ opacity: available ? 1 : 0.5 }}
                    onClick={() => setHour(String(h))}
                  >
                    {String(h).padStart(2, '0')}:00 – {
                      String(h + 3).padStart(2, '0')
                    }:00

                    <span style={{
                      display: 'block',
                      fontSize: 12,
                      marginTop: 5
                    }}>
                      {loadingSlots
                        ? 'Checking...'
                        : available
                          ? 'Available'
                          : 'Unavailable'}
                    </span>
                  </button>
                )
              })}
            </div>

            <button
              className="btn"
              type="button"
              disabled={loadingSlots || saving}
              onClick={() => setRefresh(r => r + 1)}
            >
              Refresh availability
            </button>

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
              disabled={
                saving || loadingSlots || hour === ''
              }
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
