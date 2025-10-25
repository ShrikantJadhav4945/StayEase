const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/reviews
// @desc    Create new review
// @access  Private (User only)
router.post('/', auth, authorize('user'), [
  body('bookingId').isMongoId().withMessage('Valid booking ID is required'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('title').trim().isLength({ min: 5, max: 100 }).withMessage('Title must be 5-100 characters'),
  body('comment').trim().isLength({ min: 10, max: 500 }).withMessage('Comment must be 10-500 characters'),
  body('categoryRatings.cleanliness').optional().isInt({ min: 1, max: 5 }),
  body('categoryRatings.location').optional().isInt({ min: 1, max: 5 }),
  body('categoryRatings.service').optional().isInt({ min: 1, max: 5 }),
  body('categoryRatings.value').optional().isInt({ min: 1, max: 5 }),
  body('categoryRatings.equipment').optional().isInt({ min: 1, max: 5 }),
  body('categoryRatings.atmosphere').optional().isInt({ min: 1, max: 5 }),
  body('categoryRatings.staff').optional().isInt({ min: 1, max: 5 }),
  body('categoryRatings.food').optional().isInt({ min: 1, max: 5 }),
  body('categoryRatings.ambiance').optional().isInt({ min: 1, max: 5 }),
  body('categoryRatings.speed').optional().isInt({ min: 1, max: 5 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { bookingId, rating, title, comment, categoryRatings } = req.body;

    // Check if booking exists and belongs to user
    const booking = await Booking.findById(bookingId)
      .populate('listing');
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to review this booking' });
    }

    // Check if booking is completed or confirmed
    if (!['confirmed', 'completed'].includes(booking.status)) {
      return res.status(400).json({ message: 'Can only review confirmed or completed bookings' });
    }

    // Check if review already exists for this booking
    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      return res.status(400).json({ message: 'Review already exists for this booking' });
    }

    // Create review
    const review = new Review({
      user: req.user._id,
      listing: booking.listing._id,
      booking: bookingId,
      rating,
      title,
      comment,
      categoryRatings,
      isVerified: true // Verified since it's from a real booking
    });

    await review.save();

    // Populate user details for response
    await review.populate('user', 'name avatar');

    res.status(201).json({
      message: 'Review created successfully',
      review
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ message: 'Server error during review creation' });
  }
});

// @route   GET /api/reviews/listing/:listingId
// @desc    Get reviews for a listing
// @access  Public
router.get('/listing/:listingId', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 50 }),
  query('rating').optional().isInt({ min: 1, max: 5 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { page = 1, limit = 10, rating } = req.query;
    
    const filter = { 
      listing: req.params.listingId,
      isPublic: true 
    };
    
    if (rating) {
      filter.rating = parseInt(rating);
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const reviews = await Review.find(filter)
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Review.countDocuments(filter);

    // Calculate average ratings
    const avgRatings = await Review.aggregate([
      { $match: { listing: req.params.listingId, isPublic: true } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          totalReviews: { $sum: 1 },
          ratingDistribution: {
            $push: '$rating'
          }
        }
      }
    ]);

    res.json({
      reviews,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        hasNext: skip + reviews.length < total,
        hasPrev: parseInt(page) > 1
      },
      averageRatings: avgRatings[0] || { averageRating: 0, totalReviews: 0, ratingDistribution: [] }
    });
  } catch (error) {
    console.error('Get listing reviews error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/reviews/user/my-reviews
// @desc    Get user's reviews
// @access  Private (User only)
router.get('/user/my-reviews', auth, authorize('user'), [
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

// @route   PUT /api/reviews/:id
// @desc    Update review
// @access  Private (User only)
router.put('/:id', auth, authorize('user'), [
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  body('title').optional().trim().isLength({ min: 5, max: 100 }).withMessage('Title must be 5-100 characters'),
  body('comment').optional().trim().isLength({ min: 10, max: 500 }).withMessage('Comment must be 10-500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this review' });
    }

    // Update review fields
    const updateData = req.body;
    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        review[key] = updateData[key];
      }
    });

    await review.save();

    res.json({
      message: 'Review updated successfully',
      review
    });
  } catch (error) {
    console.error('Update review error:', error);
    res.status(500).json({ message: 'Server error during review update' });
  }
});

// @route   DELETE /api/reviews/:id
// @desc    Delete review
// @access  Private (User only)
router.delete('/:id', auth, authorize('user'), async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    if (review.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this review' });
    }

    await Review.findByIdAndDelete(req.params.id);

    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    console.error('Delete review error:', error);
    res.status(500).json({ message: 'Server error during review deletion' });
  }
});

// @route   POST /api/reviews/:id/helpful
// @desc    Mark review as helpful
// @access  Private (User only)
router.post('/:id/helpful', auth, authorize('user'), [
  body('helpful').isBoolean().withMessage('Helpful must be a boolean value')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const review = await Review.findById(req.params.id);
    
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user already marked this review
    const existingHelpful = review.helpful.find(h => 
      h.user.toString() === req.user._id.toString()
    );

    if (existingHelpful) {
      // Update existing helpful vote
      existingHelpful.helpful = req.body.helpful;
    } else {
      // Add new helpful vote
      review.helpful.push({
        user: req.user._id,
        helpful: req.body.helpful
      });
    }

    await review.save();

    res.json({
      message: 'Review helpful status updated',
      helpfulCount: review.helpful.filter(h => h.helpful).length
    });
  } catch (error) {
    console.error('Update review helpful error:', error);
    res.status(500).json({ message: 'Server error during helpful update' });
  }
});

// @route   POST /api/reviews/:id/owner-response
// @desc    Add owner response to review
// @access  Private (Owner only)
router.post('/:id/owner-response', auth, authorize('owner'), [
  body('comment').trim().isLength({ min: 5, max: 300 }).withMessage('Response must be 5-300 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const review = await Review.findById(req.params.id)
      .populate('listing');
    
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if owner has access to this listing
    if (review.listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to respond to this review' });
    }

    review.ownerResponse = {
      comment: req.body.comment,
      respondedAt: new Date()
    };

    await review.save();

    res.json({
      message: 'Owner response added successfully',
      review
    });
  } catch (error) {
    console.error('Add owner response error:', error);
    res.status(500).json({ message: 'Server error during response addition' });
  }
});

module.exports = router;

