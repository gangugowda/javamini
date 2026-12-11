import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 20000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

export function getApiError(error) {
  if (error.code === 'ECONNABORTED') {
    return {
      status: 0,
      message: 'The request timed out. Please check that the Java backend is running.',
      fieldErrors: {},
      conflictingContacts: [],
    }
  }

  if (!error.response) {
    return {
      status: 0,
      message:
        'Cannot reach the Java backend. Start Spring Boot on port 8080 and make sure MySQL is running.',
      fieldErrors: {},
      conflictingContacts: [],
    }
  }

  const data = error.response.data || {}
  return {
    status: error.response.status,
    message: data.message || 'Something went wrong. Please try again.',
    fieldErrors: data.fieldErrors || {},
    conflictingContacts: data.conflictingContacts || [],
  }
}

export const contactApi = {
  list: (params) => api.get('/contacts', { params }).then((response) => response.data.data),
  search: (params) => api.get('/contacts/search', { params }).then((response) => response.data.data),
  get: (id) => api.get(`/contacts/${id}`).then((response) => response.data.data),
  create: (payload) => api.post('/contacts', payload).then((response) => response.data.data),
  update: (id, payload) => api.put(`/contacts/${id}`, payload).then((response) => response.data.data),
  remove: (id) => api.delete(`/contacts/${id}`).then((response) => response.data),
  checkDuplicate: (params) =>
    api.get('/contacts/check-duplicate', { params }).then((response) => response.data.data),
  dashboard: () => api.get('/dashboard/stats').then((response) => response.data.data),
  categories: () => api.get('/categories').then((response) => response.data.data),
  health: () => api.get('/health').then((response) => response.data.data),
  exportAll: () => api.get('/contacts/export', { responseType: 'blob' }),
  exportOne: (id) => api.get(`/contacts/${id}/export`, { responseType: 'blob' }),
  importVcards: (file) => {
    const formData = new FormData()
    formData.append('file', file)
    return api
      .post('/contacts/import', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then((response) => response.data.data)
  },
}

export default api
