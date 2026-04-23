import axios from 'axios'
import toast from 'react-hot-toast'

const api = axios.create({
  baseURL: '/api',
  timeout: 30000,
})

// Attach JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Global error handler
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const msg = err.response?.data?.detail || err.response?.data?.error || err.message
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    } else {
      toast.error(msg || 'An error occurred')
    }
    return Promise.reject(err)
  }
)

export default api

// ── Auth ──────────────────────────────────────────────────────────────────────
export const login = (email, password) =>
  api.post('/auth/login', new URLSearchParams({ username: email, password }))

export const register = (email, password, role = 'viewer') =>
  api.post('/auth/register', { email, password, role })

export const getMe = () => api.get('/auth/me')

// ── Jobs ──────────────────────────────────────────────────────────────────────
export const uploadJob = (formData) =>
  api.post('/jobs/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })

export const listJobs = (skip = 0, limit = 20) =>
  api.get('/jobs', { params: { skip, limit } })

export const getJobStatus = (id) => api.get(`/jobs/${id}/status`)

export const cancelJob = (id) => api.post(`/jobs/${id}/cancel`)

export const getJobAssets = (id, params) => api.get(`/jobs/${id}/assets`, { params })

export const downloadJobReport = (id) =>
  api.get(`/jobs/${id}/report`, { responseType: 'blob' })

// ── Assets ────────────────────────────────────────────────────────────────────
export const listAssets = (params) => api.get('/assets', { params })

export const getAsset = (id) => api.get(`/assets/${id}`)

// ── Map ───────────────────────────────────────────────────────────────────────
export const getMapAssets = (params) => api.get('/map/assets', { params })

// ── Work Orders ───────────────────────────────────────────────────────────────
export const listWorkOrders = (params) => api.get('/work-orders', { params })

export const downloadWorkOrder = (id) =>
  api.get(`/work-orders/${id}/download`, { responseType: 'blob' })

export const bulkExportWorkOrders = (jobId) =>
  api.post('/work-orders/export', { job_id: jobId }, { responseType: 'blob' })

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const getDashboardStats = () => api.get('/dashboard/stats')

// ── Users ─────────────────────────────────────────────────────────────────────
export const listUsers = () => api.get('/users')
export const updateUser = (id, data) => api.patch(`/users/${id}`, data)
export const deleteUser = (id) => api.delete(`/users/${id}`)
