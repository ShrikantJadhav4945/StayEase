import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Listings from './pages/Listings'
import ListingDetail from './pages/ListingDetail'
import UserDashboard from './pages/UserDashboard'
import OwnerDashboard from './pages/OwnerDashboard'
import CreateListing from './pages/CreateListing'
import EditListing from './pages/EditListing'
import MyBookings from './pages/MyBookings'
import MyReviews from './pages/MyReviews'
import Profile from './pages/Profile'
import LoadingSpinner from './components/LoadingSpinner'

function App() {
  const { isAuthenticated, user, loading } = useAuth()

  if (loading) {
    return <LoadingSpinner />
  }

  return (
    <Routes>
      {/* Public routes */}
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="listings" element={<Listings />} />
        <Route path="listings/:id" element={<ListingDetail />} />
        <Route 
          path="login" 
          element={!isAuthenticated ? <Login /> : <Navigate to="/" replace />} 
        />
        <Route 
          path="register" 
          element={!isAuthenticated ? <Register /> : <Navigate to="/" replace />} 
        />
        
        {/* Protected routes */}
        <Route 
          path="dashboard" 
          element={isAuthenticated ? <UserDashboard /> : <Navigate to="/login" replace />} 
        />
        <Route 
          path="owner/dashboard" 
          element={isAuthenticated && user?.role === 'owner' ? <OwnerDashboard /> : <Navigate to="/" replace />} 
        />
        <Route 
          path="owner/listings/create" 
          element={isAuthenticated && user?.role === 'owner' ? <CreateListing /> : <Navigate to="/" replace />} 
        />
        <Route 
          path="owner/listings/:id/edit" 
          element={isAuthenticated && user?.role === 'owner' ? <EditListing /> : <Navigate to="/" replace />} 
        />
        <Route 
          path="bookings" 
          element={isAuthenticated ? <MyBookings /> : <Navigate to="/login" replace />} 
        />
        <Route 
          path="reviews" 
          element={isAuthenticated ? <MyReviews /> : <Navigate to="/login" replace />} 
        />
        <Route 
          path="profile" 
          element={isAuthenticated ? <Profile /> : <Navigate to="/login" replace />} 
        />
      </Route>
    </Routes>
  )
}

export default App

