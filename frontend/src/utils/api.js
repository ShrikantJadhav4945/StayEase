import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/me'),
  updateProfile: (userData) => api.put('/auth/profile', userData),
}

// Listings API
export const listingsAPI = {
  getAll: (params = {}) => api.get('/listings', { params }),
  getById: (id) => api.get(`/listings/${id}`),
  create: (listingData) => api.post('/listings', listingData),
  update: (id, listingData) => api.put(`/listings/${id}`, listingData),
  delete: (id) => api.delete(`/listings/${id}`),
  getMyListings: () => api.get('/listings/owner/my-listings'),
}

// Bookings API
export const bookingsAPI = {
  getAll: (params = {}) => api.get('/bookings', { params }),
  getById: (id) => api.get(`/bookings/${id}`),
  create: (bookingData) => api.post('/bookings', bookingData),
  cancel: (id, reason) => api.put(`/bookings/${id}/cancel`, { reason }),
  updateStatus: (id, status) => api.put(`/bookings/${id}/status`, { status }),
  getByListing: (listingId) => api.get(`/bookings/owner/listings/${listingId}`),
}

// Reviews API
export const reviewsAPI = {
  create: (reviewData) => api.post('/reviews', reviewData),
  getByListing: (listingId, params = {}) => api.get(`/reviews/listing/${listingId}`, { params }),
  getMyReviews: (params = {}) => api.get('/reviews/user/my-reviews', { params }),
  update: (id, reviewData) => api.put(`/reviews/${id}`, reviewData),
  delete: (id) => api.delete(`/reviews/${id}`),
  markHelpful: (id, helpful) => api.post(`/reviews/${id}/helpful`, { helpful }),
  addOwnerResponse: (id, comment) => api.post(`/reviews/${id}/owner-response`, { comment }),
}

// Users API
export const usersAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: (userData) => api.put('/users/profile', userData),
  getBookings: (params = {}) => api.get('/users/bookings', { params }),
  getReviews: (params = {}) => api.get('/users/reviews', { params }),
  getDashboard: () => api.get('/users/dashboard'),
  getOwnerDashboard: () => api.get('/users/owner/dashboard'),
  updatePreferences: (preferences) => api.put('/users/preferences', preferences),
}

export default api

