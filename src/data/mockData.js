export const sections = [
  { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
  { id: 'task-management', label: 'Task Management', icon: 'request' },
  { id: 'users-all', label: 'Users', icon: 'users' },
  { id: 'categories', label: 'Categories', icon: 'category' },
  { id: 'notifications', label: 'Notifications', icon: 'bell' },
  { id: 'reports', label: 'Reports', icon: 'report' },
  { id: 'system-settings-config', label: 'App Config', icon: 'settings' },
  { id: 'system-settings-faqs', label: 'FAQs', icon: 'help' },
]

export const requestTrend = [
  { label: 'Jan', value: 31 },
  { label: 'Feb', value: 42 },
  { label: 'Mar', value: 55 },
  { label: 'Apr', value: 49 },
  { label: 'May', value: 68 },
  { label: 'Jun', value: 73 },
  { label: 'Jul', value: 84 },
  { label: 'Aug', value: 92 },
  { label: 'Sep', value: 88 },
  { label: 'Oct', value: 101 },
  { label: 'Nov', value: 115 },
  { label: 'Dec', value: 126 },
]

export const requestStatusBreakdown = [
  { label: 'Pending', value: 124, color: '#f59e0b' },
  { label: 'Active', value: 318, color: '#2447d8' },
  { label: 'Completed', value: 1022, color: '#16a34a' },
  { label: 'Cancelled', value: 41, color: '#ef4444' },
]

export const revenueTrend = [
  { label: 'Jan', value: 220 },
  { label: 'Feb', value: 280 },
  { label: 'Mar', value: 340 },
  { label: 'Apr', value: 310 },
  { label: 'May', value: 390 },
  { label: 'Jun', value: 430 },
  { label: 'Jul', value: 470 },
  { label: 'Aug', value: 530 },
]

export const cnicStatusBreakdown = [
  { label: 'Pending', value: 18, color: '#f59e0b' },
  { label: 'Approved', value: 64, color: '#16a34a' },
  { label: 'Rejected', value: 9, color: '#ef4444' },
  { label: 'Needs review', value: 12, color: '#2447d8' },
]

export const categoryBreakdown = [
  { name: 'Plumbing', requests: 2460, revenue: 'Rs. 1.62M', active: true },
  { name: 'Electrical', requests: 2010, revenue: 'Rs. 1.45M', active: true },
  { name: 'Cleaning', requests: 3740, revenue: 'Rs. 1.98M', active: true },
  { name: 'Carpentry', requests: 1120, revenue: 'Rs. 0.84M', active: true },
  { name: 'Mechanics', requests: 980, revenue: 'Rs. 0.71M', active: true },
]

export const categories = [
  { name: 'Plumbing', icon: 'request', color: '#0ea5e9', active: true, users: 412, requests: 2460 },
  { name: 'Electrical', icon: 'request', color: '#f97316', active: true, users: 388, requests: 2010 },
  { name: 'Cleaning', icon: 'request', color: '#14b8a6', active: true, users: 540, requests: 3740 },
  { name: 'Carpentry', icon: 'request', color: '#8b5cf6', active: true, users: 210, requests: 1120 },
  { name: 'Mechanics', icon: 'request', color: '#ef4444', active: true, users: 174, requests: 980 },
]

export const requests = [
  {
    id: 'RQ-12841',
    requester: 'Ahsan Raza',
    providerId: 'provider-1',
    provider: 'Muhammad Bilal',
    service: 'Electrical',
    city: 'Lahore',
    status: 'Pending',
    priority: 'High',
    amount: 'Rs. 4,200',
    scheduled: 'Today, 2:30 PM',
    createdAt: '2026-05-17T09:12:00Z',
    updatedAt: '2026-05-17T09:12:00Z',
    notes: 'Need a same-day socket repair and safety check.',
    timeline: [
      { time: '09:12', note: 'Request created from the mobile app.' },
      { time: '09:18', note: 'Auto-assigned to Electrical queue.' },
    ],
  },
  {
    id: 'RQ-12840',
    requester: 'Sara Ahmed',
    providerId: 'provider-2',
    provider: 'CleanPro Services',
    service: 'Cleaning',
    city: 'Karachi',
    status: 'Active',
    priority: 'Normal',
    amount: 'Rs. 2,800',
    scheduled: 'Today, 5:00 PM',
    createdAt: '2026-05-17T08:55:00Z',
    updatedAt: '2026-05-17T10:05:00Z',
    notes: 'Deep cleaning for an apartment handover.',
    timeline: [
      { time: '08:55', note: 'Client requested same-day cleaning.' },
      { time: '09:30', note: 'Provider accepted request.' },
    ],
  },
  {
    id: 'RQ-12839',
    requester: 'Usman Javed',
    providerId: 'provider-5',
    provider: 'Swift Plumbing',
    service: 'Plumbing',
    city: 'Islamabad',
    status: 'Completed',
    priority: 'Normal',
    amount: 'Rs. 5,500',
    scheduled: 'Now',
    createdAt: '2026-05-16T12:10:00Z',
    updatedAt: '2026-05-16T15:45:00Z',
    notes: 'Leak fixed and final inspection completed.',
    timeline: [
      { time: '12:10', note: 'Request submitted.' },
      { time: '14:00', note: 'Provider arrived on site.' },
      { time: '15:45', note: 'Request marked complete.' },
    ],
  },
  {
    id: 'RQ-12838',
    requester: 'Hira Khan',
    providerId: 'provider-3',
    provider: 'HomeFix Carpentry',
    service: 'Carpentry',
    city: 'Rawalpindi',
    status: 'Cancelled',
    priority: 'Low',
    amount: 'Rs. 8,000',
    scheduled: 'Yesterday',
    createdAt: '2026-05-15T11:15:00Z',
    updatedAt: '2026-05-15T14:00:00Z',
    notes: 'Client rescheduled after a furniture delivery delay.',
    timeline: [
      { time: '11:15', note: 'Request created.' },
      { time: '14:00', note: 'Request cancelled by client.' },
    ],
  },
  {
    id: 'RQ-12837',
    requester: 'Bilal Shah',
    providerId: 'provider-4',
    provider: 'City Mechanics',
    service: 'Mechanics',
    city: 'Faisalabad',
    status: 'Pending',
    priority: 'Normal',
    amount: 'Rs. 3,000',
    scheduled: 'Yesterday',
    createdAt: '2026-05-15T07:35:00Z',
    updatedAt: '2026-05-15T07:35:00Z',
    notes: 'Vehicle inspection request waiting for provider confirmation.',
    timeline: [{ time: '07:35', note: 'Request submitted and waiting for assignment.' }],
  },
]

export const users = [
  { id: 'user-1', name: 'Ayesha Malik', role: 'User', phone: '+92 300 1234567', city: 'Lahore', status: 'Active', requests: 12, rating: '4.9', email: 'ayesha@example.com' },
  { id: 'user-2', name: 'Muhammad Bilal', role: 'User', phone: '+92 301 7654321', city: 'Karachi', status: 'Verified', requests: 214, rating: '4.8', email: 'bilal@example.com' },
  { id: 'user-3', name: 'Sara Ahmed', role: 'User', phone: '+92 312 8881122', city: 'Islamabad', status: 'Active', requests: 7, rating: '4.6', email: 'sara@example.com' },
  { id: 'user-4', name: 'Noman Ali', role: 'User', phone: '+92 333 4448899', city: 'Rawalpindi', status: 'Suspended', requests: 141, rating: '4.2', email: 'noman@example.com' },
  { id: 'user-5', name: 'Hira Khan', role: 'User', phone: '+92 321 7776655', city: 'Multan', status: 'Active', requests: 19, rating: '4.7', email: 'hira@example.com' },
]

export const providers = [
  { id: 'provider-1', name: 'Bilal Electric Works', category: 'Electrical', docs: 'CNIC + selfie verified', approval: 'Approved', availability: 'Available', earnings: 'Rs. 184K', rating: '4.9', city: 'Lahore', servicesCompleted: 142 },
  { id: 'provider-2', name: 'CleanPro Services', category: 'Cleaning', docs: 'Pending CNIC review', approval: 'Pending', availability: 'Limited', earnings: 'Rs. 96K', rating: '4.7', city: 'Karachi', servicesCompleted: 81 },
  { id: 'provider-3', name: 'HomeFix Carpentry', category: 'Carpentry', docs: 'Verified', approval: 'Approved', availability: 'Offline', earnings: 'Rs. 122K', rating: '4.8', city: 'Rawalpindi', servicesCompleted: 95 },
  { id: 'provider-4', name: 'City Mechanics', category: 'Mechanics', docs: 'Document mismatch', approval: 'Rejected', availability: 'Offline', earnings: 'Rs. 68K', rating: '4.3', city: 'Faisalabad', servicesCompleted: 37 },
  { id: 'provider-5', name: 'Swift Plumbing', category: 'Plumbing', docs: 'Verified', approval: 'Approved', availability: 'Available', earnings: 'Rs. 201K', rating: '5.0', city: 'Islamabad', servicesCompleted: 174 },
]

export const cnicVerifications = [
  {
    id: 'CNIC-9001',
    name: 'Shamsia Ahmed',
    cnic: '35201-1234567-1',
    role: 'Provider',
    status: 'Pending',
    biometricStatus: 'Pending',
    submittedAt: '2026-05-17T08:45:00Z',
    updatedAt: '2026-05-17T08:45:00Z',
    frontPreview: '',
    backPreview: '',
    selfiePreview: '',
    logs: [{ time: '08:45', note: 'Documents submitted for review.' }],
  },
  {
    id: 'CNIC-9002',
    name: 'Ahsan Raza',
    cnic: '35201-7654321-3',
    role: 'Client',
    status: 'Approved',
    biometricStatus: 'Passed',
    submittedAt: '2026-05-16T11:20:00Z',
    updatedAt: '2026-05-16T12:05:00Z',
    frontPreview: '',
    backPreview: '',
    selfiePreview: '',
    logs: [{ time: '11:20', note: 'Auto-verified after biometric pass.' }],
  },
  {
    id: 'CNIC-9003',
    name: 'Hira Khan',
    cnic: '35201-5432167-8',
    role: 'Provider',
    status: 'Rejected',
    biometricStatus: 'Failed',
    submittedAt: '2026-05-15T13:10:00Z',
    updatedAt: '2026-05-15T14:00:00Z',
    frontPreview: '',
    backPreview: '',
    selfiePreview: '',
    logs: [{ time: '14:00', note: 'CNIC mismatch detected during manual review.' }],
  },
]

export const notifications = [
  { id: 'notif-1', title: 'Pending provider approvals', body: '3 providers are waiting for document review.', audience: 'Admins', channel: 'In-app', time: '5 min ago', read: false },
  { id: 'notif-2', title: 'Requests surge in Lahore', body: 'Electrical and plumbing requests are up 18% today.', audience: 'Providers', channel: 'Push', time: '1 hour ago', read: false },
  { id: 'notif-3', title: 'Payout batch completed', body: '42 provider payouts were marked successful.', audience: 'Providers', channel: 'Email', time: 'Today', read: true },
]

export const activityFeed = [
  { id: 'activity-1', title: 'RQ-12841 created', body: 'New request submitted from Lahore.', time: '2 min ago' },
  { id: 'activity-2', title: 'CNIC review approved', body: 'Ahsan Raza passed manual document verification.', time: '18 min ago' },
  { id: 'activity-3', title: 'Provider assignment updated', body: 'CleanPro Services assigned to request RQ-12840.', time: '42 min ago' },
  { id: 'activity-4', title: 'Unread alert dispatched', body: 'Support team received an escalation alert.', time: 'Today' },
]

export const reportCards = [
  { label: 'Request report', value: '1,622 completed this month' },
  { label: 'Revenue report', value: 'Rs. 2.14M processed this month' },
  { label: 'User activity', value: '3,842 active users in the last 7 days' },
  { label: 'Provider performance', value: '4.8 average rating across approved providers' },
]

export const payments = [
  { ref: 'WT-81021', request: 'RQ-12839', user: 'Usman Javed', method: 'Wallet top-up', amount: 'Rs. 5,500', status: 'Completed', gateway: 'JazzCash' },
  { ref: 'WT-81020', request: 'RQ-12838', user: 'Hira Khan', method: 'Provider payout', amount: 'Rs. 8,000', status: 'Completed', gateway: 'Bank transfer' },
  { ref: 'WT-81019', request: 'RQ-12841', user: 'Ahsan Raza', method: 'Card payment', amount: 'Rs. 4,200', status: 'Pending', gateway: 'Stripe' },
  { ref: 'WT-81018', request: 'RQ-12837', user: 'Bilal Shah', method: 'Refund', amount: 'Rs. 3,000', status: 'Refunded', gateway: 'Bank transfer' },
]

export const reviews = [
  { client: 'Ayesha Malik', provider: 'Bilal Electric Works', rating: 5, comment: 'On time and fixed the issue quickly.', status: 'Visible', flagged: false },
  { client: 'Sara Ahmed', provider: 'CleanPro Services', rating: 4, comment: 'Good quality, could improve communication.', status: 'Visible', flagged: false },
  { client: 'Usman Javed', provider: 'City Mechanics', rating: 2, comment: 'Left before finishing the job.', status: 'Flagged', flagged: true },
  { client: 'Hira Khan', provider: 'HomeFix Carpentry', rating: 5, comment: 'Great craftsmanship and fair price.', status: 'Visible', flagged: false },
]

export const summaryHighlights = [
  { label: 'Open request queue', value: 14 },
  { label: 'Open support tickets', value: 28 },
  { label: 'Pending refunds', value: 7 },
  { label: 'Unread notifications', value: 96 },
]

export const authUser = {
  email: 'shamsiaiqbal@admin.com',
  password: 'shamsia123',
  name: 'Shamsia',
  role: 'Administrator',
}

export function createSeedState() {
  return {
    requests,
    users,
    providers,
    cnicVerifications,
    notifications,
    activityFeed,
    categories,
    taskOffers: [],
    taskMedia: [],
    conversations: [],
    messages: [],
    supportTickets: [],
    supportMessages: [],
    blockedUsers: [],
    userDocuments: [],
    wallets: [],
    paymentMethods: [],
    walletTransactions: [],
    promotions: [],
    referrals: [],
    bookmarks: [],
    savedLocations: [],
    socialAccounts: [],
    appConfig: [],
    faqs: [],
    payments: [
      { ref: 'WT-81021', request: 'RQ-12839', user: 'Usman Javed', method: 'Wallet top-up', amount: 'Rs. 5,500', status: 'Completed', gateway: 'JazzCash' },
      { ref: 'WT-81020', request: 'RQ-12838', user: 'Hira Khan', method: 'Provider payout', amount: 'Rs. 8,000', status: 'Completed', gateway: 'Bank transfer' },
      { ref: 'WT-81019', request: 'RQ-12841', user: 'Ahsan Raza', method: 'Card payment', amount: 'Rs. 4,200', status: 'Pending', gateway: 'Stripe' },
      { ref: 'WT-81018', request: 'RQ-12837', user: 'Bilal Shah', method: 'Refund', amount: 'Rs. 3,000', status: 'Refunded', gateway: 'Bank transfer' },
    ],
    reviews: [
      { client: 'Ayesha Malik', provider: 'Bilal Electric Works', rating: 5, comment: 'On time and fixed the issue quickly.', status: 'Visible', flagged: false },
      { client: 'Sara Ahmed', provider: 'CleanPro Services', rating: 4, comment: 'Good quality, could improve communication.', status: 'Visible', flagged: false },
      { client: 'Usman Javed', provider: 'City Mechanics', rating: 2, comment: 'Left before finishing the job.', status: 'Flagged', flagged: true },
      { client: 'Hira Khan', provider: 'HomeFix Carpentry', rating: 5, comment: 'Great craftsmanship and fair price.', status: 'Visible', flagged: false },
    ],
  }
}