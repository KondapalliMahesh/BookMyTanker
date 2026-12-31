import AdminOverview from './AdminOverview'
import { useState, useEffect } from 'react'
import { supabase } from './supabase'

export default function AdminDashboard({ onBack }) {
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [filter, setFilter] = useState('all')
  const [showOverview, setShowOverview] = useState(false)

  useEffect(() => {
    loadSuppliers()
  }, [])

  async function loadSuppliers() {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase.rpc(
        'admin_list_suppliers'
      )

      if (error) throw error

      setSuppliers(data || [])
    } catch (err) {
      setSuppliers([])
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  async function reviewSupplier(id, status) {
    if (saving) return

    if (!window.confirm(`Confirm supplier status: ${status}?`)) {
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    try {
      const { error } = await supabase.rpc(
        'admin_review_supplier',
        {
          p_supplier_id: id,
          p_status: status
        }
      )

      if (error) throw error

      setMessage(`Supplier ${status} successfully!`)
      await loadSuppliers()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const filteredSuppliers = suppliers.filter(s =>
    filter === 'all' ||
    s.verification_status === filter
  )
  
  if (showOverview) {
  return (
    <AdminOverview
      onBack={() => setShowOverview(false)}
    />
  )
}
  return (
    <div>
      <div className="back">
        <button onClick={onBack}>‹</button>
        Admin dashboard
      </div>

      <div className="card">
        <div className="eyebrow">BookMyTanker Administration</div>
        <h2>Supplier management</h2>
        <button
  className="btn"
  onClick={() => setShowOverview(true)}
>
  Marketplace overview
</button>

        <p>Total suppliers: {suppliers.length}</p>

        <p>
          Pending: {
            suppliers.filter(s =>
              s.verification_status === 'pending'
            ).length
          }
        </p>

        <p>
          Verified: {
            suppliers.filter(s =>
              s.verification_status === 'verified'
            ).length
          }
        </p>

        <p>
          Rejected: {
            suppliers.filter(s =>
              s.verification_status === 'rejected'
            ).length
          }
        </p>

        <button
          className="btn"
          disabled={loading || saving}
          onClick={loadSuppliers}
        >
          Refresh suppliers
        </button>
      </div>

      <div className="cap">Filter suppliers</div>

      <select
        className="input"
        value={filter}
        onChange={e => setFilter(e.target.value)}
      >
        <option value="all">All suppliers</option>
        <option value="pending">Pending</option>
        <option value="verified">Verified</option>
        <option value="rejected">Rejected</option>
      </select>

      {loading && <p>Loading suppliers...</p>}

      {!loading && !error && filteredSuppliers.length === 0 && (
        <div className="card">No matching suppliers.</div>
      )}

      {filteredSuppliers.map(supplier => (
        <div className="card"
          key={supplier.id}
          style={{ marginTop: 16 }}>

          <h2>{supplier.business_name}</h2>
          <p>Phone: {supplier.phone}</p>
          <p>Service area: {supplier.service_area}</p>

          <p>
            <b>Status:</b> {supplier.verification_status}
          </p>

          {supplier.verification_status === 'pending' && (
            <>
              <button
                className="btn"
                disabled={saving || loading}
                onClick={() =>
                  reviewSupplier(supplier.id, 'verified')
                }
              >
                Approve supplier
              </button>

              <button
                className="btn red"
                disabled={saving || loading}
                onClick={() =>
                  reviewSupplier(supplier.id, 'rejected')
                }
              >
                Reject supplier
              </button>
            </>
          )}
        </div>
      ))}

      {error && (
        <p role="alert" style={{ color: 'red' }}>{error}</p>
      )}

      {message && (
        <p role="status" style={{ color: 'green' }}>
          {message}
        </p>
      )}
    </div>
  )
}
