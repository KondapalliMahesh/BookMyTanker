
import { useState, useEffect } from 'react'
import { supabase } from './supabase'

export default function Notifications({ onBack }) {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    loadNotifications()
  }, [])

  async function loadNotifications() {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id, message, is_read, created_at')
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error

      setNotifications(data || [])
    } catch (err) {
      setNotifications([])
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function markAsRead(id = null) {
    if (saving) return

    setSaving(true)
    setError('')

    try {
      let query = supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('is_read', false)

      if (id) {
        query = query.eq('id', id)
      }

      const { error } = await query

      if (error) throw error

      await loadNotifications()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="back">
        <button onClick={onBack}>‹</button>
        Notifications
      </div>

      <button
        className="btn"
        disabled={loading || saving}
        onClick={loadNotifications}
      >
        Refresh notifications
      </button>

      <button
        className="btn red"
        disabled={loading || saving}
        onClick={() => markAsRead()}
      >
        Mark all as read
      </button>

      {loading && <p>Loading notifications...</p>}

      {!loading && !error && notifications.length === 0 && (
        <div className="card" style={{ marginTop: 16 }}>
          No notifications yet.
        </div>
      )}

      {notifications.map(notification => (
        <div
          className="card"
          key={notification.id}
          style={{
            marginTop: 16,
            background: notification.is_read
              ? '#ffffff'
              : '#e6f0ee'
          }}
        >
          <p><b>{notification.message}</b></p>

          <p className="mut">
            {new Date(notification.created_at).toLocaleString(
              'en-IN',
              { timeZone: 'Asia/Kolkata' }
            )}
          </p>

          {!notification.is_read && (
            <button
              className="book"
              disabled={saving || loading}
              onClick={() => markAsRead(notification.id)}
            >
              Mark as read
            </button>
          )}
        </div>
      ))}

      {error && (
        <p role="alert" style={{ color: 'red' }}>
          {error}
        </p>
      )}
    </div>
  )
}
