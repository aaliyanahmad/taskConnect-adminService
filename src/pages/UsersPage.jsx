import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Badge, DataTable, Modal, Panel, SectionHeader, Toolbar } from '../components/PageCommon'
import { Icon } from '../components/Icon'
import { useSupabase } from '../hooks/useSupabase'
import './users.css'

const DOCUMENT_BUCKET_CANDIDATES = [
  import.meta.env.VITE_SUPABASE_DOCUMENTS_BUCKET,
  import.meta.env.VITE_SUPABASE_STORAGE_BUCKET,
  'user-documents',
  'user_documents',
  'documents',
  'document-uploads',
  'verification-documents',
  'cnic-documents',
  'uploads',
].filter(Boolean)

function firstValue(record, keys) {
  for (const key of keys) {
    const value = record?.[key]
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      return value
    }
  }

  return ''
}

function formatTimestamp(value) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  return date.toLocaleString()
}

function toTitleCase(value) {
  return String(value || '')
    .replace(/[_-]/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function toBadgeTone(value) {
  const normalized = String(value || '').toLowerCase()
  if (normalized.includes('approved') || normalized.includes('passed') || normalized.includes('verified') || normalized.includes('completed')) return 'green'
  if (normalized.includes('pending') || normalized.includes('review')) return 'amber'
  if (normalized.includes('rejected') || normalized.includes('failed') || normalized.includes('blocked') || normalized.includes('suspended')) return 'rose'
  return 'blue'
}

function normalizeAccountRole(role) {
  const normalized = String(role || '').toLowerCase()
  if (normalized === 'admin') return 'Admin'
  return 'User'
}

function resolveVerificationStatus(profile) {
  if (!profile) return 'Unverified'
  if (profile.is_verified || String(profile.v_status || '').toLowerCase() === 'verified') return 'Verified'
  if (profile.v_status) return toTitleCase(profile.v_status)
  return 'Unverified'
}

function normalizeTabParam(value) {
  const normalized = String(value || '').trim().toLowerCase()
  if (['profiles', 'documents', 'blocked', 'verification'].includes(normalized)) {
    return normalized
  }
  return 'profiles'
}

function normalizeRoleFilter(value) {
  const normalized = String(value || '').trim().toLowerCase()
  if (normalized === 'user') return 'User'
  if (normalized === 'admin') return 'Admin'
  return 'All'
}

function normalizeStatusFilter(value) {
  const normalized = String(value || '').trim().toLowerCase()
  if (normalized === 'verified') return 'Verified'
  if (normalized === 'pending') return 'Pending'
  if (normalized === 'unverified') return 'Unverified'
  if (normalized === 'rejected') return 'Rejected'
  return 'All'
}

function normalizeVerificationStatusFilter(value) {
  const normalized = String(value || '').trim().toLowerCase()
  if (normalized === 'pending') return 'Pending'
  if (normalized === 'approved') return 'Approved'
  if (normalized === 'rejected') return 'Rejected'
  if (normalized === 'stored') return 'Stored'
  return 'All'
}

function formatBytes(value) {
  const size = Number(value)
  if (!Number.isFinite(size) || size <= 0) return '—'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

function isStorageFolder(item) {
  return item?.metadata == null && item?.id == null
}

function joinStoragePath(basePath, name) {
  return basePath ? `${basePath}/${name}` : name
}

async function listBucketDocuments(supabaseClient, bucketName, maxDepth = 4) {
  const documents = []
  const queue = [{ path: '', depth: 0 }]

  while (queue.length) {
    const { path, depth } = queue.shift()
    const { data, error } = await supabaseClient.storage.from(bucketName).list(path, {
      limit: 1000,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    })

    if (error) {
      throw error
    }

    for (const item of data ?? []) {
      const fullPath = joinStoragePath(path, item.name)

      if (isStorageFolder(item)) {
        if (depth < maxDepth) {
          queue.push({ path: fullPath, depth: depth + 1 })
        }
        continue
      }

      documents.push({
        bucket: bucketName,
        path: fullPath,
        name: item.name || fullPath,
        updatedAt: item.updated_at || item.created_at || item.last_accessed_at || '',
        size: item.metadata?.size ?? item.metadata?.contentLength ?? item.metadata?.content_length ?? 0,
        mimeType: item.metadata?.mimetype || item.metadata?.mimeType || '',
        raw: item,
      })
    }
  }

  return documents
}

async function discoverStorageDocuments(supabaseClient) {
  const buckets = new Map()

  try {
    const { data } = await supabaseClient.storage.listBuckets()
    for (const bucket of data ?? []) {
      if (!bucket?.name) continue
      buckets.set(bucket.name, bucket)
    }
  } catch {
    for (const bucketName of DOCUMENT_BUCKET_CANDIDATES) {
      buckets.set(bucketName, { name: bucketName, public: false })
    }
  }

  const preferredBuckets = [...buckets.values()]
    .filter((bucket) => /doc|file|upload|verify|cnic|identity/i.test(bucket.name))
    .map((bucket) => bucket.name)

  const bucketNames = preferredBuckets.length
    ? preferredBuckets
    : (buckets.size ? [...buckets.keys()] : DOCUMENT_BUCKET_CANDIDATES)

  const results = []
  for (const bucketName of bucketNames) {
    try {
      const bucketDocuments = await listBucketDocuments(supabaseClient, bucketName)
      results.push(...bucketDocuments)
    } catch {
      continue
    }
  }

  return results
}

function normalizeDocumentRecord({ document, profile, index, source }) {
  const matchedRecord = profile ?? document
  const documentStatus = document.rejection_reason
    ? 'Rejected'
    : (profile?.is_verified || String(profile?.v_status || '').toLowerCase() === 'verified')
      ? 'Approved'
      : document.submitted_at
        ? 'Pending'
        : 'Stored'

  const biometricStatus = profile?.is_verified ? 'Verified' : 'Pending'

  return {
    key: `${source}:${String(document.bucket || 'database')}:${String(document.path || firstValue(document, ['id']) || index)}`,
    profileId: matchedRecord?.id || firstValue(document, ['user_id', 'profile_id', 'owner_id', 'userId', 'profileId']) || `profile-${index}`,
    name: firstValue(matchedRecord ?? document, ['name', 'full_name', 'fullName', 'display_name', 'displayName']) || document.name || 'Unknown user',
    email: firstValue(matchedRecord ?? document, ['email']) || '—',
    phone: firstValue(matchedRecord ?? document, ['phone', 'mobile']) || '—',
    city: firstValue(matchedRecord ?? document, ['city', 'location']) || '—',
    role: normalizeAccountRole(firstValue(matchedRecord ?? document, ['role', 'user_role', 'account_type'])),
    userStatus: resolveVerificationStatus(profile),
    documentStatus,
    biometricStatus,
    cnic: firstValue(document, ['cnic', 'cnic_number', 'cnicNumber']) || firstValue(matchedRecord ?? document, ['cnic', 'cnic_number', 'cnicNumber']) || '—',
    bucket: document.bucket || 'database',
    path: document.path || firstValue(document, ['path', 'storage_path', 'file_path']) || '',
    fileName: document.name || firstValue(document, ['name', 'file_name', 'filename']) || 'Document',
    fileSize: formatBytes(document.size || firstValue(document, ['size', 'file_size']) || 0),
    mimeType: document.mimeType || firstValue(document, ['mime_type', 'mimetype']) || '',
    updatedAt: document.updatedAt || firstValue(document, ['updated_at', 'updatedAt', 'created_at', 'createdAt']) || firstValue(matchedRecord ?? document, ['updated_at', 'updatedAt', 'created_at', 'createdAt']) || '',
    previewUrl: firstValue(document, ['previewUrl', 'preview_url', 'url', 'public_url', 'cnic_front_url', 'cnic_back_url', 'face_selfie_url']) || '',
    frontPreview: firstValue(document, ['cnic_front_url', 'front_preview', 'frontPreview']) || '',
    backPreview: firstValue(document, ['cnic_back_url', 'back_preview', 'backPreview']) || '',
    selfiePreview: firstValue(document, ['face_selfie_url', 'selfie_preview', 'selfiePreview']) || '',
    rejectionReason: firstValue(document, ['rejection_reason', 'rejectionReason']) || '',
    submittedAt: firstValue(document, ['submitted_at', 'submittedAt']) || '',
    documentId: firstValue(document, ['id']) || '',
    userId: firstValue(document, ['user_id']) || '',
    source,
    raw: document.raw ?? document,
  }
}

export function UsersPage() {
  const { supabase } = useSupabase()
  const [activeTab, setActiveTab] = useState('profiles')
  const [query, setQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({
    id: '',
    name: '',
    role: 'user',
    phone: '',
    city: '',
    status: 'pending',
    cnic: '',
    selfieUrl: '',
    biometricStatus: 'pending',
  })
  const [formError, setFormError] = useState('')
  const [profiles, setProfiles] = useState([])
  const [profilesLoading, setProfilesLoading] = useState(true)
  const [profilesError, setProfilesError] = useState('')
  const [documents, setDocuments] = useState([])
  const [documentsLoading, setDocumentsLoading] = useState(true)
  const [documentsError, setDocumentsError] = useState('')
  const [blockedUsers, setBlockedUsers] = useState([])
  const [blockedUsersLoading, setBlockedUsersLoading] = useState(true)
  const [blockedUsersError, setBlockedUsersError] = useState('')
  const [verificationStatusFilter, setVerificationStatusFilter] = useState('All')
  const [verificationSelectedId, setVerificationSelectedId] = useState('')
  const [verificationPreviewOpen, setVerificationPreviewOpen] = useState(false)
  const [verificationPreviewImage, setVerificationPreviewImage] = useState('')
  const [biometricLoading, setBiometricLoading] = useState(false)
  const [verificationError, setVerificationError] = useState('')
  const [verificationForm, setVerificationForm] = useState({
    userId: '',
    name: '',
    cnic: '',
    issueDate: '',
    expiryDate: '',
    frontUrl: '',
    backUrl: '',
    selfieUrl: '',
  })
  const [kpiModalKey, setKpiModalKey] = useState('')

  useEffect(() => {
    const applyHashFilters = () => {
      const params = new URLSearchParams(window.location.hash.split('?')[1] || '')
      const tabParam = params.get('tab')
      const roleParam = params.get('role')
      const statusParam = params.get('status')
      const queryParam = params.get('query')
      const verificationStatusParam = params.get('verificationStatus')

      setActiveTab(normalizeTabParam(tabParam))
      setRoleFilter(normalizeRoleFilter(roleParam))
      setStatusFilter(normalizeStatusFilter(statusParam))
      setQuery(queryParam ? String(queryParam) : '')
      setVerificationStatusFilter(normalizeVerificationStatusFilter(verificationStatusParam))
    }

    applyHashFilters()
    window.addEventListener('hashchange', applyHashFilters)
    return () => window.removeEventListener('hashchange', applyHashFilters)
  }, [])

  const loadUserDocuments = useCallback(async () => {
    setDocumentsLoading(true)
    setDocumentsError('')
    setProfilesLoading(true)
    setProfilesError('')

    const [profilesResult, storageResult, documentsResult] = await Promise.allSettled([
      supabase.from('profiles').select('*'),
      discoverStorageDocuments(supabase),
      supabase.from('user_documents').select('*'),
    ])

    const profilesError = profilesResult.status === 'rejected' ? profilesResult.reason : profilesResult.value.error
    const storageError = storageResult.status === 'rejected' ? storageResult.reason : null
    const documentsTableError = documentsResult.status === 'rejected' ? documentsResult.reason : documentsResult.value.error

    const profilesData = profilesResult.status === 'fulfilled' && !profilesResult.value.error
      ? (profilesResult.value.data ?? []).slice().sort((left, right) => {
          const leftTime = new Date(firstValue(left, ['created_at', 'updated_at', 'createdAt', 'updatedAt'])).getTime()
          const rightTime = new Date(firstValue(right, ['created_at', 'updated_at', 'createdAt', 'updatedAt'])).getTime()
          return rightTime - leftTime
        })
      : []

    const storageDocuments = storageResult.status === 'fulfilled'
      ? storageResult.value.slice().sort((left, right) => {
          const leftTime = new Date(firstValue(left, ['updatedAt', 'updated_at', 'created_at', 'createdAt'])).getTime()
          const rightTime = new Date(firstValue(right, ['updatedAt', 'updated_at', 'created_at', 'createdAt'])).getTime()
          return rightTime - leftTime
        })
      : []

    const tableDocuments = documentsResult.status === 'fulfilled' && !documentsResult.value.error
      ? (documentsResult.value.data ?? []).slice().sort((left, right) => {
          const leftTime = new Date(firstValue(left, ['created_at', 'updated_at', 'createdAt', 'updatedAt'])).getTime()
          const rightTime = new Date(firstValue(right, ['created_at', 'updated_at', 'createdAt', 'updatedAt'])).getTime()
          return rightTime - leftTime
        })
      : []

    const storageRecords = storageDocuments.map((document, index) => {
      const ownerId = String(firstValue(document.raw, ['user_id', 'profile_id', 'owner_id', 'userId', 'profileId']) || '')
      const matchedProfile = profilesData.find((profile) => String(profile.id) === ownerId)
        ?? profilesData.find((profile) => String(firstValue(profile, ['email'])) && String(firstValue(profile, ['email'])) === String(firstValue(document.raw, ['email'])))
        ?? profilesData.find((profile) => String(firstValue(profile, ['phone'])) && String(firstValue(profile, ['phone'])) === String(firstValue(document.raw, ['phone'])))
        ?? profilesData.find((profile) => String(firstValue(profile, ['name', 'full_name', 'fullName'])) === String(firstValue(document.raw, ['name', 'full_name', 'fullName'])))

      return normalizeDocumentRecord({ document, profile: matchedProfile, index, source: 'storage' })
    })

    const tableRecords = tableDocuments.map((document, index) => {
      const ownerId = String(firstValue(document, ['user_id', 'profile_id', 'owner_id', 'userId', 'profileId']) || '')
      const matchedProfile = profilesData.find((profile) => String(profile.id) === ownerId)
        ?? profilesData.find((profile) => String(firstValue(profile, ['email'])) && String(firstValue(profile, ['email'])) === String(firstValue(document, ['email'])))
        ?? profilesData.find((profile) => String(firstValue(profile, ['phone'])) && String(firstValue(profile, ['phone'])) === String(firstValue(document, ['phone'])))
        ?? profilesData.find((profile) => String(firstValue(profile, ['name', 'full_name', 'fullName'])) === String(firstValue(document, ['name', 'full_name', 'fullName'])))

      return normalizeDocumentRecord({ document: { ...document, bucket: 'database', path: firstValue(document, ['path', 'storage_path', 'file_path']) || '', name: firstValue(document, ['name', 'file_name', 'filename']) || 'Document' }, profile: matchedProfile, index, source: 'table' })
    })

    const combined = [...tableRecords, ...storageRecords]

    setProfiles(profilesData)
    setProfilesLoading(false)
    setDocuments(combined)
    const errorMessages = []
    if (profilesError) errorMessages.push(String(profilesError.message || profilesError))
    if (storageError) errorMessages.push(String(storageError.message || storageError))
    if (documentsTableError && !combined.length) errorMessages.push(String(documentsTableError.message || documentsTableError))

    setDocumentsError(errorMessages.join(' • '))
    setProfilesError(profilesError ? String(profilesError.message || profilesError) : '')
    setDocumentsLoading(false)
  }, [supabase])

  const loadBlockedUsers = useCallback(async () => {
    setBlockedUsersLoading(true)
    setBlockedUsersError('')

    const { data, error } = await supabase
      .from('blocked_users')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      setBlockedUsersError(error.message || 'Failed to load blocked users.')
      setBlockedUsers([])
      setBlockedUsersLoading(false)
      return
    }

    const rows = data ?? []
    if (!rows.length) {
      setBlockedUsers([])
      setBlockedUsersLoading(false)
      return
    }

    const profileIds = [...new Set(rows.flatMap((row) => [row.blocker_id, row.blocked_id]).filter(Boolean))]
    const { data: profilesData, error: profilesError } = await supabase
      .from('profiles')
      .select('id, full_name, phone, role, city, v_status, is_verified')
      .in('id', profileIds)

    if (profilesError) {
      setBlockedUsersError(profilesError.message || 'Failed to load blocked user profiles.')
      setBlockedUsers([])
      setBlockedUsersLoading(false)
      return
    }

    const profileMap = (profilesData ?? []).reduce((acc, profile) => {
      acc[profile.id] = profile
      return acc
    }, {})

    const normalized = rows.map((row) => ({
      id: row.id,
      blockedAt: row.created_at,
      reason: row.reason || '—',
      blocker: profileMap[row.blocker_id],
      blocked: profileMap[row.blocked_id],
    }))

    setBlockedUsers(normalized)
    setBlockedUsersLoading(false)
  }, [supabase])

  useEffect(() => {
    let active = true

    loadUserDocuments().catch((error) => {
      if (!active) return
      setDocumentsError(error instanceof Error ? error.message : 'Failed to load user documents.')
      setDocuments([])
      setDocumentsLoading(false)
      setProfilesError(error instanceof Error ? error.message : 'Failed to load profiles.')
      setProfiles([])
      setProfilesLoading(false)
    })

    return () => {
      active = false
    }
  }, [loadUserDocuments])

  useEffect(() => {
    let active = true

    loadBlockedUsers().catch((error) => {
      if (!active) return
      setBlockedUsersError(error instanceof Error ? error.message : 'Failed to load blocked users.')
      setBlockedUsers([])
      setBlockedUsersLoading(false)
    })

    return () => {
      active = false
    }
  }, [loadBlockedUsers])

  const normalizedUsers = useMemo(() => profiles.map((profile) => {
    const ratingValue = Number(profile.avg_rating)
    const statusValue = String(profile.v_status || (profile.is_verified ? 'verified' : 'unverified'))
    const normalizedRoleValue = String(profile.role || '').toLowerCase() === 'admin' ? 'admin' : 'user'
    return {
      id: profile.id,
      name: profile.full_name || 'Unnamed user',
      role: normalizeAccountRole(profile.role),
      roleValue: normalizedRoleValue,
      phone: profile.phone || '—',
      city: profile.city || '—',
      requests: Number.isFinite(profile.total_tasks_posted) ? profile.total_tasks_posted : 0,
      rating: Number.isFinite(ratingValue) ? ratingValue.toFixed(1) : '—',
      status: resolveVerificationStatus(profile),
      statusValue,
      email: profile.email || '—',
      createdAt: profile.created_at || profile.updated_at || '',
      raw: profile,
    }
  }), [profiles])

  const filteredUsers = useMemo(() => normalizedUsers.filter((user) => {
    const matchesQuery = [user.name, user.phone, user.city, user.email].join(' ').toLowerCase().includes(query.toLowerCase())
    const matchesRole = roleFilter === 'All' || user.role === roleFilter
    const matchesStatus = statusFilter === 'All' || user.status === statusFilter
    return matchesQuery && matchesRole && matchesStatus
  }), [normalizedUsers, query, roleFilter, statusFilter])

  const profileStats = useMemo(() => {
    const totals = {
      total: profiles.length,
      admins: profiles.filter((profile) => String(profile.role || '').toLowerCase() === 'admin').length,
      users: profiles.filter((profile) => String(profile.role || '').toLowerCase() !== 'admin').length,
      verified: profiles.filter((profile) => profile.is_verified || String(profile.v_status || '').toLowerCase() === 'verified').length,
    }
    return totals
  }, [profiles])

  const filteredDocuments = useMemo(
    () => documents.filter((record) => {
      const search = [
        record.name,
        record.email,
        record.phone,
        record.city,
        record.cnic,
        record.documentStatus,
        record.biometricStatus,
        record.bucket,
        record.path,
        record.fileName,
      ].join(' ').toLowerCase()
      return search.includes(query.toLowerCase())
    }),
    [documents, query],
  )

  const filteredBlockedUsers = useMemo(
    () => blockedUsers.filter((record) => {
      const search = [
        record.reason,
        record.blocker?.full_name,
        record.blocker?.phone,
        record.blocked?.full_name,
        record.blocked?.phone,
      ].join(' ').toLowerCase()
      return search.includes(query.toLowerCase())
    }),
    [blockedUsers, query],
  )

  const verificationRecords = useMemo(() => documents
    .filter((record) => record.source === 'table')
    .map((record) => ({
      id: record.documentId || record.key,
      documentId: record.documentId || record.key,
      userId: record.userId || record.profileId,
      name: record.name,
      cnic: record.cnic,
      role: record.role,
      status: record.documentStatus,
      biometricStatus: record.biometricStatus,
      submittedAt: record.submittedAt,
      updatedAt: formatTimestamp(record.updatedAt),
      frontPreview: record.frontPreview,
      backPreview: record.backPreview,
      selfiePreview: record.selfiePreview,
      logs: [
        record.submittedAt ? { time: formatTimestamp(record.submittedAt), note: 'Submitted document.' } : null,
        record.updatedAt ? { time: formatTimestamp(record.updatedAt), note: 'Last updated.' } : null,
      ].filter(Boolean),
    })), [documents])

  const filteredVerification = useMemo(
    () => verificationRecords.filter((record) => {
      const search = [record.id, record.name, record.cnic, record.role, record.status, record.biometricStatus].join(' ').toLowerCase()
      const matchesStatus = verificationStatusFilter === 'All' || record.status === verificationStatusFilter
      return search.includes(query.toLowerCase()) && matchesStatus
    }),
    [query, verificationRecords, verificationStatusFilter],
  )

  useEffect(() => {
    if (!verificationSelectedId && filteredVerification[0]) {
      setVerificationSelectedId(filteredVerification[0].id)
    }
  }, [filteredVerification, verificationSelectedId])

  const selectedVerification = filteredVerification.find((record) => record.id === verificationSelectedId) ?? filteredVerification[0] ?? null

  const verificationStats = useMemo(() => ({
    pending: verificationRecords.filter((record) => String(record.status).toLowerCase() === 'pending').length,
    completed: verificationRecords.filter((record) => String(record.status).toLowerCase() === 'approved').length,
    biometricPending: verificationRecords.filter((record) => String(record.biometricStatus).toLowerCase() === 'pending').length,
  }), [verificationRecords])

  const columns = [
    { key: 'name', label: 'User' },
    { key: 'role', label: 'Role' },
    { key: 'phone', label: 'Phone' },
    { key: 'city', label: 'City' },
    { key: 'requests', label: 'Tasks posted' },
    { key: 'rating', label: 'Avg rating' },
    { key: 'status', label: 'Verification' },
    { key: 'actions', label: 'Actions' },
  ]

  const kpiConfig = [
    { key: 'all', label: 'Total users', filter: (user) => Boolean(user) },
    { key: 'admins', label: 'Admins', filter: (user) => user.role === 'Admin' },
    { key: 'users', label: 'Users', filter: (user) => user.role === 'User' },
    { key: 'verified', label: 'Verified', filter: (user) => user.status === 'Verified' },
  ]

  const kpiSelection = kpiConfig.find((item) => item.key === kpiModalKey) ?? null
  const kpiRows = kpiSelection
    ? normalizedUsers.filter((user) => kpiSelection.filter(user))
    : []

  function openCreate() {
    setEditingId(null)
    setForm({
      id: '',
      name: '',
      role: 'user',
      phone: '',
      city: '',
      status: 'pending',
      cnic: '',
      selfieUrl: '',
      biometricStatus: 'pending',
    })
    setFormError('')
    setModalOpen(true)
  }

  function handleKpiClick(filter) {
    setKpiModalKey(filter)
    setActiveTab('profiles')
    setQuery('')

    if (filter === 'admins') {
      setRoleFilter('Admin')
      setStatusFilter('All')
      return
    }

    if (filter === 'users') {
      setRoleFilter('User')
      setStatusFilter('All')
      return
    }

    if (filter === 'verified') {
      setRoleFilter('All')
      setStatusFilter('Verified')
      return
    }

    setRoleFilter('All')
    setStatusFilter('All')
  }

  function openEdit(user) {
    setEditingId(user.id)
    setForm({
      id: user.id,
      name: user.raw?.full_name || user.name,
      role: user.roleValue || 'user',
      phone: user.raw?.phone || user.phone,
      city: user.raw?.city || user.city,
      status: user.statusValue || 'unverified',
      cnic: '',
      selfieUrl: '',
      biometricStatus: user.raw?.is_verified ? 'verified' : 'pending',
    })
    setFormError('')
    setModalOpen(true)
  }

  async function saveUser(event) {
    event.preventDefault()
    setFormError('')

    const normalizedRole = String(form.role || 'user').toLowerCase()
    const profileRole = normalizedRole === 'admin' ? 'admin' : 'client'
    const biometricValue = String(form.biometricStatus || 'pending').toLowerCase()
    const resolvedStatus = biometricValue === 'verified'
      ? 'verified'
      : biometricValue === 'rejected'
        ? 'rejected'
        : (form.status || 'pending')

    const payload = {
      full_name: form.name,
      phone: form.phone || null,
      city: form.city || null,
      role: profileRole,
      v_status: resolvedStatus,
      is_verified: resolvedStatus === 'verified',
    }

    try {
      if (!editingId) {
        if (!form.id) {
          setFormError('User ID is required for new profiles.')
          return
        }
        if (!form.cnic) {
          setFormError('CNIC is required for new profiles.')
          return
        }
        if (!form.selfieUrl) {
          setFormError('Selfie URL is required for new profiles.')
          return
        }
      }

      if (editingId) {
        const { error } = await supabase.from('profiles').update(payload).eq('id', editingId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('profiles').insert({ id: form.id, ...payload })
        if (error) throw error
      }

      const targetUserId = editingId || form.id
      if (targetUserId && (form.cnic || form.selfieUrl)) {
        const docPayload = {
          user_id: targetUserId,
          full_name_cnic: form.name || null,
          cnic_number: form.cnic || null,
          face_selfie_url: form.selfieUrl || null,
          submitted_at: new Date().toISOString(),
          rejection_reason: biometricValue === 'rejected' ? 'Rejected by admin' : null,
        }

        const { error: docError } = await supabase
          .from('user_documents')
          .upsert(docPayload, { onConflict: 'user_id' })
        if (docError) throw docError
      }

      await loadUserDocuments()
      setModalOpen(false)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Failed to save profile.')
    }
  }

  async function deleteUser(userId) {
    setFormError('')
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', userId)
      if (error) throw error
      await loadUserDocuments()
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete profile.'
      setFormError(message)
      setProfilesError(message)
    }
  }

  async function submitVerification(event) {
    event.preventDefault()
    setVerificationError('')

    try {
      if (!verificationForm.userId) {
        setVerificationError('User ID is required to create a verification record.')
        return
      }

      const { data, error } = await supabase
        .from('user_documents')
        .insert({
          user_id: verificationForm.userId,
          full_name_cnic: verificationForm.name || null,
          cnic_number: verificationForm.cnic,
          issue_date: verificationForm.issueDate || null,
          expiry_date: verificationForm.expiryDate || null,
          cnic_front_url: verificationForm.frontUrl || null,
          cnic_back_url: verificationForm.backUrl || null,
          face_selfie_url: verificationForm.selfieUrl || null,
          submitted_at: new Date().toISOString(),
        })
        .select('*')
        .single()

      if (error) throw error
      await loadUserDocuments()
      setVerificationSelectedId(data?.id || '')
      setVerificationForm({ userId: '', name: '', cnic: '', issueDate: '', expiryDate: '', frontUrl: '', backUrl: '', selfieUrl: '' })
    } catch (error) {
      setVerificationError(error instanceof Error ? error.message : 'Failed to submit verification.')
    }
  }

  async function updateVerificationStatus(record, decision) {
    if (!record) return
    setVerificationError('')

    try {
      if (decision === 'Approved') {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ is_verified: true, v_status: 'verified' })
          .eq('id', record.userId)
        if (profileError) throw profileError

        const { error: docError } = await supabase
          .from('user_documents')
          .update({ rejection_reason: null })
          .eq('id', record.documentId)
        if (docError) throw docError
      } else {
        const { error: docError } = await supabase
          .from('user_documents')
          .update({ rejection_reason: 'Rejected by admin' })
          .eq('id', record.documentId)
        if (docError) throw docError

        const { error: profileError } = await supabase
          .from('profiles')
          .update({ is_verified: false })
          .eq('id', record.userId)
        if (profileError) throw profileError
      }

      await loadUserDocuments()
    } catch (error) {
      setVerificationError(error instanceof Error ? error.message : 'Failed to update verification status.')
    }
  }

  async function runBiometricCheck() {
    if (!selectedVerification) return
    setBiometricLoading(true)
    await new Promise((resolve) => setTimeout(resolve, 700))
    const digits = Number(selectedVerification.cnic.replace(/\D/g, '').slice(-1))
    const decision = digits % 2 === 0 ? 'Approved' : 'Rejected'
    await updateVerificationStatus(selectedVerification, decision)
    setBiometricLoading(false)
  }

  return (
    <div className="page-stack users-page">
      <SectionHeader
        eyebrow="User Management"
        title="Profiles, documents, and verification"
        description="Manage admin and user accounts, review Supabase-stored user documents, and complete CNIC checks from one workspace."
        action={<button className="primary-button" type="button" onClick={openCreate}><Icon name="plus" /> Add user</button>}
      />

      <section className="users-kpi-grid">
        {[
          { key: 'all', label: 'Total users', value: profileStats.total },
          { key: 'admins', label: 'Admins', value: profileStats.admins },
          { key: 'users', label: 'Users', value: profileStats.users },
          { key: 'verified', label: 'Verified', value: profileStats.verified },
        ].map((stat) => (
          <button key={stat.key} className="users-kpi-card" type="button" onClick={() => handleKpiClick(stat.key)}>
            <span>{stat.label}</span>
            <strong>{profilesLoading ? '—' : stat.value}</strong>
          </button>
        ))}
      </section>

      <Toolbar className="users-toolbar">
        <div className="row-actions">
          <button className={`ghost-button ${activeTab === 'profiles' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('profiles')}>User Profiles</button>
          <button className={`ghost-button ${activeTab === 'documents' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('documents')}>User Documents</button>
          <button className={`ghost-button ${activeTab === 'blocked' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('blocked')}>Blocked Users</button>
          <button className={`ghost-button ${activeTab === 'verification' ? 'active' : ''}`} type="button" onClick={() => setActiveTab('verification')}>Document Verification</button>
        </div>
      </Toolbar>

      {activeTab === 'profiles' ? (
        <Panel title="Registered accounts" subtitle="Users mapped to profiles with Admin/User mode visibility">
          <Toolbar>
            <label className="toolbar-field">
              <span>Search</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, phone, city or email" />
            </label>
            <label className="toolbar-field select-field">
              <span>Role</span>
              <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
                {['All', 'User', 'Admin'].map((role) => <option key={role}>{role}</option>)}
              </select>
            </label>
            <label className="toolbar-field select-field">
              <span>Status</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                {['All', 'Verified', 'Pending', 'Unverified', 'Rejected'].map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
          </Toolbar>
          {profilesLoading ? <p className="table-hint">Loading profiles from Supabase...</p> : null}
          {profilesError ? <div className="form-error">{profilesError}</div> : null}
          <DataTable
            columns={columns}
            rows={filteredUsers}
            rowKey="id"
            renderCell={(key, row) => {
              if (key === 'status') {
                return <Badge tone={toBadgeTone(row.status)}>{row.status}</Badge>
              }

              if (key === 'role') {
                return <Badge tone={row.role === 'Admin' ? 'violet' : 'blue'}>{row.role}</Badge>
              }

              if (key === 'actions') {
                return (
                  <div className="row-actions">
                    <button className="text-button" type="button" onClick={() => openEdit(row)}>Edit</button>
                    <button className="text-button danger" type="button" onClick={() => deleteUser(row.id)}>Delete</button>
                  </div>
                )
              }

              return row[key]
            }}
          />
        </Panel>
      ) : null}

      {activeTab === 'documents' ? (
        <Panel title="User Documents" subtitle="Live user_documents rows and matched storage files from Supabase">
          <Toolbar>
            <label className="toolbar-field">
              <span>Search</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, CNIC, phone, or bucket" />
            </label>
          </Toolbar>
          {documentsLoading ? <p className="table-hint">Loading user documents from Supabase...</p> : null}
          {documentsError ? <div className="form-error">{documentsError}</div> : null}
          <DataTable
            columns={[
              { key: 'name', label: 'User' },
              { key: 'cnic', label: 'CNIC' },
              { key: 'bucket', label: 'Source' },
              { key: 'documentStatus', label: 'Status' },
              { key: 'biometricStatus', label: 'Biometric' },
              { key: 'updatedAt', label: 'Updated' },
            ]}
            rows={filteredDocuments}
            rowKey="key"
            renderCell={(key, row) => {
              if (key === 'documentStatus') {
                return <Badge tone={toBadgeTone(row.documentStatus)}>{row.documentStatus}</Badge>
              }
              if (key === 'biometricStatus') {
                return <Badge tone={toBadgeTone(row.biometricStatus)}>{row.biometricStatus}</Badge>
              }
              if (key === 'updatedAt') {
                return formatTimestamp(row.updatedAt)
              }
              if (key === 'bucket') {
                return row.bucket || 'database'
              }
              return row[key]
            }}
          />
        </Panel>
      ) : null}

      {activeTab === 'blocked' ? (
        <Panel title="Blocked users" subtitle="Live blocked_users rows from Supabase">
          <Toolbar>
            <label className="toolbar-field">
              <span>Search</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name, phone, or reason" />
            </label>
          </Toolbar>
          {blockedUsersLoading ? <p className="table-hint">Loading blocked users...</p> : null}
          {blockedUsersError ? <div className="form-error">{blockedUsersError}</div> : null}
          {!blockedUsersLoading && !blockedUsersError && filteredBlockedUsers.length === 0 ? (
            <p className="table-hint">No blocked users found in Supabase.</p>
          ) : null}
          <DataTable
            columns={[
              { key: 'blockedName', label: 'Blocked user' },
              { key: 'blockedPhone', label: 'Blocked phone' },
              { key: 'blockerName', label: 'Blocked by' },
              { key: 'reason', label: 'Reason' },
              { key: 'blockedAt', label: 'Blocked at' },
            ]}
            rows={filteredBlockedUsers.map((row) => ({
              ...row,
              blockedName: row.blocked?.full_name || '—',
              blockedPhone: row.blocked?.phone || '—',
              blockerName: row.blocker?.full_name || '—',
            }))}
            rowKey="id"
            renderCell={(key, row) => {
              if (key === 'blockedAt') {
                return formatTimestamp(row.blockedAt)
              }
              return row[key]
            }}
          />
        </Panel>
      ) : null}

      {activeTab === 'verification' ? (
        <>
          <section className="two-column-grid">
            <Panel title="Verification intake" subtitle="Capture CNIC front, back, and selfie documents">
              <form className="form-card" onSubmit={submitVerification}>
                <label>User ID<input value={verificationForm.userId} onChange={(event) => setVerificationForm({ ...verificationForm, userId: event.target.value })} placeholder="uuid from profiles" /></label>
                <label>Name on CNIC<input value={verificationForm.name} onChange={(event) => setVerificationForm({ ...verificationForm, name: event.target.value })} /></label>
                <label>CNIC<input value={verificationForm.cnic} onChange={(event) => setVerificationForm({ ...verificationForm, cnic: event.target.value })} placeholder="35201-1234567-1" /></label>
                <label>Issue date<input type="date" value={verificationForm.issueDate} onChange={(event) => setVerificationForm({ ...verificationForm, issueDate: event.target.value })} /></label>
                <label>Expiry date<input type="date" value={verificationForm.expiryDate} onChange={(event) => setVerificationForm({ ...verificationForm, expiryDate: event.target.value })} /></label>
                <label>CNIC front URL<input value={verificationForm.frontUrl} onChange={(event) => setVerificationForm({ ...verificationForm, frontUrl: event.target.value })} placeholder="https://..." /></label>
                <label>CNIC back URL<input value={verificationForm.backUrl} onChange={(event) => setVerificationForm({ ...verificationForm, backUrl: event.target.value })} placeholder="https://..." /></label>
                <label>Selfie URL<input value={verificationForm.selfieUrl} onChange={(event) => setVerificationForm({ ...verificationForm, selfieUrl: event.target.value })} placeholder="https://..." /></label>
                {verificationError ? <div className="form-error">{verificationError}</div> : null}
                <div className="form-actions">
                  <button className="ghost-button" type="button" onClick={() => setVerificationForm({ userId: '', name: '', cnic: '', issueDate: '', expiryDate: '', frontUrl: '', backUrl: '', selfieUrl: '' })}>Reset</button>
                  <button className="primary-button" type="submit"><Icon name="check" /> Submit verification</button>
                </div>
              </form>
            </Panel>

            <Panel title="Verification status" subtitle="Pending and completed CNIC checks">
              <div className="snapshot-list">
                <div className="snapshot-item"><span>Pending</span><strong>{verificationStats.pending}</strong></div>
                <div className="snapshot-item"><span>Completed</span><strong>{verificationStats.completed}</strong></div>
                <div className="snapshot-item"><span>Biometric pending</span><strong>{verificationStats.biometricPending}</strong></div>
              </div>

              <Toolbar>
                <label className="toolbar-field select-field">
                  <span>Status</span>
                  <select value={verificationStatusFilter} onChange={(event) => setVerificationStatusFilter(event.target.value)}>
                    {['All', 'Pending', 'Approved', 'Rejected', 'Stored'].map((status) => <option key={status}>{status}</option>)}
                  </select>
                </label>
              </Toolbar>

              <div className="notification-list compact">
                {filteredVerification.map((record) => (
                  <button key={record.id} className={`notification-card notification-card-button ${verificationSelectedId === record.id ? 'is-selected' : ''}`} type="button" onClick={() => setVerificationSelectedId(record.id)}>
                    <strong>{record.name}</strong>
                    <p>{record.cnic}</p>
                    <div className="notification-meta">
                      <span>{record.role}</span>
                      <span>{record.updatedAt}</span>
                      <Badge tone={toBadgeTone(record.status)}>{record.status}</Badge>
                    </div>
                  </button>
                ))}
              </div>
            </Panel>
          </section>

          <section className="two-column-grid">
            <Panel title="Detailed review" subtitle="Approve, reject, and simulate biometric verification">
              {selectedVerification ? (
                <div className="request-detail">
                  <div className="detail-top">
                    <div>
                      <strong>{selectedVerification.name}</strong>
                      <p>{selectedVerification.cnic} · {selectedVerification.role}</p>
                    </div>
                    <Badge tone={toBadgeTone(selectedVerification.status)}>{selectedVerification.status}</Badge>
                  </div>

                  <div className="snapshot-list">
                    <div className="snapshot-item"><span>Biometric</span><strong>{selectedVerification.biometricStatus}</strong></div>
                    <div className="snapshot-item"><span>Submitted</span><strong>{formatTimestamp(selectedVerification.submittedAt)}</strong></div>
                    <div className="snapshot-item"><span>Updated</span><strong>{formatTimestamp(selectedVerification.updatedAt)}</strong></div>
                  </div>

                  <div className="form-actions">
                    <button className="ghost-button" type="button" onClick={() => updateVerificationStatus(selectedVerification, 'Approved')}>Approve</button>
                    <button className="ghost-button" type="button" onClick={() => updateVerificationStatus(selectedVerification, 'Rejected')}>Reject</button>
                    <button className="primary-button" type="button" onClick={runBiometricCheck} disabled={biometricLoading}>{biometricLoading ? 'Checking...' : 'Run biometric check'}</button>
                  </div>

                  <div className="timeline-list">
                    {(selectedVerification.logs || []).map((log) => (
                      <div key={`${selectedVerification.id}-${log.time}-${log.note}`} className="timeline-item">
                        <span>{log.time}</span>
                        <p>{log.note}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </Panel>

            <Panel title="Document preview" subtitle="Open stored uploads in a quick preview modal">
              <div className="category-grid">
                {['frontPreview', 'backPreview', 'selfiePreview'].map((key) => (
                  <button key={key} className="preview-card" type="button" onClick={() => { setVerificationPreviewImage(selectedVerification?.[key] || '') ; setVerificationPreviewOpen(true) }}>
                    <strong>{key.replace('Preview', '')}</strong>
                    <p>{selectedVerification?.[key] ? 'Preview document' : 'No upload yet'}</p>
                  </button>
                ))}
              </div>
            </Panel>
          </section>
        </>
      ) : null}

      <Modal open={modalOpen} title={editingId ? 'Edit user' : 'Add user'} onClose={() => setModalOpen(false)}>
        <form className="form-card" onSubmit={saveUser}>
          {!editingId ? (
            <label>User ID<input required value={form.id} onChange={(event) => setForm({ ...form, id: event.target.value })} placeholder="auth.users id" /></label>
          ) : null}
          <label>Name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
          <label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>
          <label>City<input value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} /></label>
          <label>Role<select value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}>{['user', 'admin'].map((role) => <option key={role}>{toTitleCase(role)}</option>)}</select></label>
          <label>CNIC<input required={!editingId} value={form.cnic} onChange={(event) => setForm({ ...form, cnic: event.target.value })} placeholder="35201-1234567-1" /></label>
          <label>Selfie URL<input required={!editingId} value={form.selfieUrl} onChange={(event) => setForm({ ...form, selfieUrl: event.target.value })} placeholder="https://..." /></label>
          <label>Biometric<select value={form.biometricStatus} onChange={(event) => setForm({ ...form, biometricStatus: event.target.value })}>{['pending', 'verified', 'rejected'].map((status) => <option key={status}>{toTitleCase(status)}</option>)}</select></label>
          <label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{['pending', 'verified', 'rejected'].map((status) => <option key={status}>{toTitleCase(status)}</option>)}</select></label>
          {formError ? <div className="form-error">{formError}</div> : null}
          <div className="form-actions">
            <button className="ghost-button" type="button" onClick={() => setModalOpen(false)}>Cancel</button>
            <button className="primary-button" type="submit">Save user</button>
          </div>
        </form>
      </Modal>

      <Modal open={verificationPreviewOpen} title="Document preview" onClose={() => setVerificationPreviewOpen(false)}>
        {verificationPreviewImage ? <img src={verificationPreviewImage} alt="Document preview" className="preview-image" /> : <p>No image available.</p>}
      </Modal>

      <Modal
        open={Boolean(kpiSelection)}
        title={kpiSelection ? `${kpiSelection.label} records` : 'User records'}
        onClose={() => setKpiModalKey('')}
      >
        {kpiSelection ? (
          <DataTable
            columns={[
              { key: 'name', label: 'User' },
              { key: 'role', label: 'Role' },
              { key: 'phone', label: 'Phone' },
              { key: 'city', label: 'City' },
              { key: 'status', label: 'Verification' },
            ]}
            rows={kpiRows}
            rowKey="id"
            renderCell={(key, row) => {
              if (key === 'status') {
                return <Badge tone={toBadgeTone(row.status)}>{row.status}</Badge>
              }
              if (key === 'role') {
                return <Badge tone={row.role === 'Admin' ? 'violet' : 'blue'}>{row.role}</Badge>
              }
              return row[key]
            }}
          />
        ) : null}
      </Modal>

    </div>
  )
}