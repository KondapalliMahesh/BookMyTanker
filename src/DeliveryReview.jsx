
import { useState } from 'react'
import { supabase } from './supabase'

export default function DeliveryReview({
  bookingId,
  review,
  onSubmitted
}) {
  const [open, setOpen] = useState(false)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function submitReview(e) {
    e.preventDefault()
    setError('')

    if (rating < 1 || rating > 5) {
      setError('Please select a rating.')
      return
    }

    if (saving) return

    setSaving(true)

    try {
      const { error } = await supabase.rpc(
        'submit_tanker_review',
        {
          p_booking_id: bookingId,
          p_rating: rating,
          p_comment: comment.trim()
        }
      )

      if (error) throw error

      setOpen(false)
      await onSubmitted()
    } catch (err) {
      setError(
        err.code === '23505'
          ? 'You have already reviewed this booking.'
          : err.message
      )
    } finally {
      setSaving(false)
    }
  }

  if (review) {
    return (
      <div style={{ marginTop: 16 }}>
        <b style={{ color: '#e5a100', fontSize: 24 }}>
          {'★'.repeat(review.rating)}
          {'☆'.repeat(5 - review.rating)}
        </b>

        <p>{review.comment}</p>
        <p className="mut">Review submitted</p>
      </div>
    )
  }

  if (!open) {
    return (
      <button
        className="btn"
        onClick={() => setOpen(true)}
      >
        Rate delivery
      </button>
    )
  }

  return (
    <form onSubmit={submitReview}>
      <h2>Rate your delivery</h2>

      <div className="row" style={{ margin: '16px 0' }}>
        {[1, 2, 3, 4, 5].map(n => (
          <button
            key={n}
            type="button"
            aria-label={`${n} star rating`}
            disabled={saving}
            onClick={() => setRating(n)}
            style={{
              border: 0,
              background: 'none',
              fontSize: 34,
              padding: 2,
              color: n <= rating ? '#e5a100' : '#cccccc'
            }}
          >
            ★
          </button>
        ))}
      </div>

      <textarea
        className="input"
        placeholder="Write your review (optional)"
        value={comment}
        maxLength={500}
        onChange={e => setComment(e.target.value)}
      />

      {error && (
        <p style={{ color: 'red' }}>{error}</p>
      )}

      <button
        className="btn"
        type="submit"
        disabled={saving || rating === 0}
      >
        {saving ? 'Submitting...' : 'Submit review'}
      </button>

      <button
        className="btn red"
        type="button"
        disabled={saving}
        onClick={() => setOpen(false)}
      >
        Cancel
      </button>
    </form>
  )
}
