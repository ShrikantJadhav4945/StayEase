const express = require('express');
const { body, validationResult, query } = require('express-validator');
const User = require('../models/User');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', auth, async (req, res) => {
  try {
    res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        avatar: req.user.avatar,
        phone: req.user.phone,
        address: req.user.address,
        preferences: req.user.preferences,
        isVerified: req.user.isVerified,
        createdAt: req.user.createdAt
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', auth, [
  body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('phone').optional().trim().isMobilePhone().withMessage('Please provide a valid phone number'),
  body('address.street').optional().trim().isLength({ min: 5, max: 100 }).withMessage('Street must be 5-100 characters'),
  body('address.city').optional().trim().isLength({ min: 2, max: 50 }).withMessage('City must be 2-50 characters'),
  body('address.state').optional().trim().isLength({ min: 2, max: 50 }).withMessage('State must be 2-50 characters'),
  body('address.zipCode').optional().trim().isLength({ min: 3, max: 10 }).withMessage('Zip code must be 3-10 characters'),
  body('address.country').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Country must be 2-50 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const updateData = req.body;
    
    // Remove sensitive fields that shouldn't be updated through this route
    delete updateData.password;
    delete updateData.email;
    delete updateData.role;
    delete updateData.isVerified;

    const user = await User.findByIdAndUpdate(
      req.user._id,
      updateData,
      { new: true, runValidators: true }
    ).select('-password');

    res.json({
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error during profile update' });
  }
});

// @route   GET /api/users/bookings
// @desc    Get user's booking history
// @access  Private (User only)
router.get('/bookings', auth, authorize('user'), [
  query('status').optional().isIn(['pending', 'confirmed', 'cancelled', 'completed']),
  query('category').optional().isIn(['hotel', 'gym', 'cafe']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { status, category, page = 1, limit = 10 } = req.query;
    
    const filter = { user: req.user._id };
    if (status) filter.status = status;
    if (category) filter.category = category;

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const bookings = await Booking.find(filter)
      .populate('listing', 'name category address images rating')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Booking.countDocuments(filter);

    // Get booking statistics
    const stats = await Booking.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    res.json({
      bookings,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        hasNext: skip + bookings.length < total,
        hasPrev: parseInt(page) > 1
      },
      stats
    });
  } catch (error) {
    console.error('Get user bookings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/reviews
// @desc    Get user's reviews
// @access  Private (User only)
router.get('/reviews', auth, authorize('user'), [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { page = 1, limit = 10 } = req.query;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const reviews = await Review.find({ user: req.user._id })
      .populate('listing', 'name category address images')
      .populate('booking', 'status createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Review.countDocuments({ user: req.user._id });

    res.json({
      reviews,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        hasNext: skip + reviews.length < total,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    console.error('Get user reviews error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/dashboard
// @desc    Get user dashboard data
// @access  Private (User only)
router.get('/dashboard', auth, authorize('user'), async (req, res) => {
  try {
    // Get recent bookings
    const recentBookings = await Booking.find({ user: req.user._id })
      .populate('listing', 'name category address images')
      .sort({ createdAt: -1 })
      .limit(5);

    // Get booking statistics
    const bookingStats = await Booking.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get total spent
    const totalSpent = await Booking.aggregate([
      { $match: { user: req.user._id, status: { $in: ['confirmed', 'completed'] } } },
      {
        $group: {
          _id: null,
          total: { $sum: '$payment.amount' }
        }
      }
    ]);

    // Get favorite categories
    const favoriteCategories = await Booking.aggregate([
      { $match: { user: req.user._id } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({
      recentBookings,
      stats: {
        totalBookings: bookingStats.reduce((sum, stat) => sum + stat.count, 0),
        bookingStats,
        totalSpent: totalSpent[0]?.total || 0,
        favoriteCategories
      }
    });
  } catch (error) {
    console.error('Get user dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/users/owner/dashboard
// @desc    Get owner dashboard data
// @access  Private (Owner only)
router.get('/owner/dashboard', auth, authorize('owner'), async (req, res) => {
  try {
    const Listing = require('../models/Listing');
    
    // Get owner's listings
    const listings = await Listing.find({ owner: req.user._id })
      .select('name category rating isActive createdAt')
      .sort({ createdAt: -1 });

    // Get listing statistics
    const listingStats = await Listing.aggregate([
      { $match: { owner: req.user._id } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          avgRating: { $avg: '$rating.average' }
        }
      }
    ]);

    // Get recent bookings for owner's listings
    const recentBookings = await Booking.find({
      listing: { $in: listings.map(l => l._id) }
    })
      .populate('user', 'name email')
      .populate('listing', 'name category')
      .sort({ createdAt: -1 })
      .limit(10);

    // Get booking statistics
    const bookingStats = await Booking.aggregate([
      { $match: { listing: { $in: listings.map(l => l._id) } } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get revenue
    const revenue = await Booking.aggregate([
      { 
        $match: { 
          listing: { $in: listings.map(l => l._id) },
          status: { $in: ['confirmed', 'completed'] }
        } 
      },
      {
        $group: {
          _id: null,
          total: { $sum: '$payment.amount' }
        }
      }
    ]);

    // Get recent reviews
    const recentReviews = await Review.find({
      listing: { $in: listings.map(l => l._id) }
    })
      .populate('user', 'name avatar')
      .populate('listing', 'name category')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      listings,
      stats: {
        totalListings: listings.length,
        activeListings: listings.filter(l => l.isActive).length,
        listingStats,
        totalBookings: bookingStats.reduce((sum, stat) => sum + stat.count, 0),
        bookingStats,
        revenue: revenue[0]?.total || 0
      },
      recentBookings,
      recentReviews
    });
  } catch (error) {
    console.error('Get owner dashboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/users/preferences
// @desc    Update user preferences
// @access  Private
router.put('/preferences', auth, [
  body('notifications.email').optional().isBoolean(),
  body('notifications.sms').optional().isBoolean()
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { notifications } = req.body;
    
    if (notifications) {
      req.user.preferences.notifications = {
        ...req.user.preferences.notifications,
        ...notifications
      };
    }

    await req.user.save();

    res.json({
      message: 'Preferences updated successfully',
      preferences: req.user.preferences
    });
  } catch (error) {
    console.error('Update preferences error:', error);
    res.status(500).json({ message: 'Server error during preferences update' });
  }
});

module.exports = router;

