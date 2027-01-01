import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  headers: {
    'Content-Type': 'application/json',
  },
})

// Attach JWT token to every request if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// On 401, clear the session and redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login'
      }
    }
    return Promise.reject(error)
  },
)

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
}

export const bookApi = {
  getAll: () => api.get('/books'),
  getOne: (id) => api.get(`/books/${id}`),
  create: (data) => api.post('/books', data),
  update: (id, data) => api.put(`/books/${id}`, data),
  delete: (id) => api.delete(`/books/${id}`),
  search: (query) => api.get(`/books/search?q=${encodeURIComponent(query)}`),
  searchByISBN: (isbn) => api.get(`/books/isbn/${isbn}`),
}

export const sessionApi = {
  getAll: () => api.get('/sessions'),
  getByBook: (bookId) => api.get(`/sessions/book/${bookId}`),
  create: (data) => api.post('/sessions', data),
  update: (id, data) => api.put(`/sessions/${id}`, data),
  updateProgress: (id, currentPage) =>
    api.patch(`/sessions/${id}/progress`, { current_page: currentPage }),
  delete: (id) => api.delete(`/sessions/${id}`),
}

export const statsApi = {
  getDashboard: () => api.get('/stats/dashboard'),
  getMonthly: () => api.get('/stats/monthly'),
  getGenres: () => api.get('/stats/genres'),
}

export default api