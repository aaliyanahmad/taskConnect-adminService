import React, { useMemo, useState } from 'react'
import { Badge, Modal, Panel, SectionHeader } from '../components/PageCommon'
import { Icon } from '../components/Icon'
import { useAdmin } from '../hooks/useAdmin'
import { mapStatusTone } from '../services/adminApi'

export function CategoriesPage() {
  const { state, actions } = useAdmin()
  const [selectedCategory, setSelectedCategory] = useState(state.categories[0]?.id ?? '')
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({ name: '', color: '#0ea5e9', active: true, sortOrder: 0 })

  const profileLookup = useMemo(() => {
    const lookup = new Map()
    state.users.forEach((user) => {
      lookup.set(user.id, user)
    })
    return lookup
  }, [state.users])

  const categories = useMemo(() => state.categories.map((category) => {
    const normalizedName = normalizeCategoryName(category.name)
    const relatedTasks = state.requests.filter((task) => {
      if (task.category_id && task.category_id === category.id) return true
      const taskCategoryName = normalizeCategoryName(task.category || task.service)
      return taskCategoryName && taskCategoryName === normalizedName
    })

    const users = new Set()
    relatedTasks.forEach((task) => {
      if (task.client_id) {
        users.add(task.client_id)
      } else if (task.requester) {
        users.add(task.requester)
      }
    })

    return {
      ...category,
      color: category.color_hex || category.color || '#0ea5e9',
      is_active: category.is_active ?? category.active ?? true,
      requests: relatedTasks.length,
      users: users.size,
    }
  }), [state.categories, state.requests])

  const selectedCategoryData = categories.find((category) => category.id === selectedCategory) ?? categories[0] ?? null

  const categoryProfiles = useMemo(
    () => state.requests
      .filter((task) => {
        if (!selectedCategoryData) return false
        if (task.category_id && task.category_id === selectedCategoryData.id) return true
        const taskCategoryName = normalizeCategoryName(task.category || task.service)
        return taskCategoryName && taskCategoryName === normalizeCategoryName(selectedCategoryData.name)
      })
      .map((task) => ({
        id: task.id,
        name: task.requester || profileLookup.get(task.client_id)?.full_name || 'Unknown client',
        role: task.assigned_tasker_id ? 'Tasker' : 'Client',
        city: task.city || task.state || 'Not set',
        status: toTitleCase(normalizeStatus(task.status)),
      })),
    [selectedCategoryData, state.requests, profileLookup],
  )

  async function saveCategory(event) {
    event.preventDefault()
    const category = await actions.addCategory({
      name: form.name,
      color_hex: form.color,
      is_active: form.active,
      sort_order: Number(form.sortOrder),
      icon_name: 'category',
    })
    setSelectedCategory(category.id)
    setCreateOpen(false)
    setForm({ name: '', color: '#0ea5e9', active: true, sortOrder: 0 })
  }

  return (
    <div className="page-stack">
      <SectionHeader
        eyebrow="Categories"
        title="Manage skills and drill down into matching profiles"
        description="Click a category to inspect users currently associated with that skill from active request data."
        action={<button className="primary-button" type="button" onClick={() => setCreateOpen(true)}><Icon name="plus" /> New category</button>}
      />

      <section className="category-grid">
        {categories.map((category) => (
          <article key={category.id} className="category-card" style={{ cursor: 'pointer', outline: selectedCategory === category.id ? `2px solid ${category.color}` : 'none' }} onClick={() => setSelectedCategory(category.id)}>
            <div className="category-chip" style={{ background: category.color }} />
            <h3>{category.name}</h3>
            <p>{category.requests.toLocaleString()} requests</p>
            <strong>{category.users} users</strong>
            <Badge tone={category.is_active ? 'green' : 'rose'}>{category.is_active ? 'Active' : 'Inactive'}</Badge>
          </article>
        ))}
      </section>

      <Panel title="Category administration" subtitle="Structure, ordering, and activation state">
        <div className="table-wrap compact-table">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Users</th>
                <th>Requests</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
                {categories.map((category) => (
                <tr key={category.id}>
                  <td>{category.name}</td>
                  <td>{category.users}</td>
                  <td>{category.requests.toLocaleString()}</td>
                  <td><Badge tone={category.is_active ? 'green' : 'rose'}>{category.is_active ? 'Active' : 'Inactive'}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title={`${selectedCategoryData?.name || selectedCategory} profiles`} subtitle="Users currently tied to this skill category">
        {categoryProfiles.length ? (
          <div className="table-wrap compact-table">
            <table>
              <thead>
                <tr>
                  <th>Profile</th>
                  <th>Role</th>
                  <th>City</th>
                  <th>Task</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {categoryProfiles.map((profile) => (
                  <tr key={`${profile.id}-${profile.name}`}>
                    <td>{profile.name}</td>
                    <td><Badge tone="blue">{profile.role}</Badge></td>
                    <td>{profile.city}</td>
                    <td>{profile.id}</td>
                    <td><Badge tone={mapStatusTone(profile.status)}>{profile.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>No users found for this category yet.</p>
        )}
      </Panel>

      <Modal open={createOpen} title="New category" onClose={() => setCreateOpen(false)}>
        <form className="form-card" onSubmit={saveCategory}>
          <label>Name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label>Color<input type="color" value={form.color} onChange={(event) => setForm({ ...form, color: event.target.value })} /></label>
          <label>Sort order<input type="number" min="0" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: event.target.value })} /></label>
          <label>Status<select value={String(form.active)} onChange={(event) => setForm({ ...form, active: event.target.value === 'true' })}><option value="true">Active</option><option value="false">Inactive</option></select></label>
          <div className="form-actions">
            <button className="ghost-button" type="button" onClick={() => setCreateOpen(false)}>Cancel</button>
            <button className="primary-button" type="submit">Add category</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function normalizeCategoryName(value) {
  return String(value || '').trim().toLowerCase()
}

function normalizeStatus(status) {
  const value = String(status || '').toLowerCase().replace(/\s+/g, '_')
  if (!value) return 'unknown'
  if (value === 'pending') return 'open'
  if (value === 'active') return 'in_progress'
  return value
}

function toTitleCase(value) {
  return String(value || '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\w\S*/g, (word) => word.charAt(0).toUpperCase() + word.slice(1))
}