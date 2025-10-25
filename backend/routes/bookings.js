const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Booking = require('../models/Booking');
const Listing = require('../models/Listing');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/bookings
// @desc    Create new booking
// @access  Private (User only)
router.post('/', auth, authorize('user'), [
  body('listingId').isMongoId().withMessage('Valid listing ID is required'),
  body('category').isIn(['hotel', 'gym', 'cafe']).withMessage('Invalid category'),
  body('hotelBooking.checkIn').optional().isISO8601().withMessage('Valid check-in date required'),
  body('hotelBooking.checkOut').optional().isISO8601().withMessage('Valid check-out date required'),
  body('hotelBooking.guests').optional().isInt({ min: 1 }).withMessage('At least 1 guest required'),
  body('gymBooking.startDate').optional().isISO8601().withMessage('Valid start date required'),
  body('gymBooking.endDate').optional().isISO8601().withMessage('Valid end date required'),
  body('cafeBooking.reservationDate').optional().isISO8601().withMessage('Valid reservation date required'),
  body('cafeBooking.reservationTime').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).withMessage('Valid time format required'),
  body('cafeBooking.guests').optional().isInt({ min: 1 }).withMessage('At least 1 guest required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { listingId, category, ...bookingData } = req.body;

    // Check if listing exists and is active
    const listing = await Listing.findById(listingId);
    if (!listing || !listing.isActive) {
      return res.status(404).json({ message: 'Listing not found or inactive' });
    }

    // Validate category matches listing category
    if (listing.category !== category) {
      return res.status(400).json({ message: 'Booking category does not match listing category' });
    }

    // Calculate total price based on category
    let totalPrice = 0;
    const bookingDetails = {};

    if (category === 'hotel') {
      const { roomType, checkIn, checkOut, guests } = bookingData.hotelBooking;
      
      // Find room type and calculate price
      const room = listing.hotelDetails.rooms.find(r => r.type === roomType);
      if (!room) {
        return res.status(400).json({ message: 'Room type not available' });
      }

      const checkInDate = new Date(checkIn);
      const checkOutDate = new Date(checkOut);
      const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
      
      totalPrice = room.price * nights;
      bookingDetails.hotelBooking = {
        roomType,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        guests,
        totalPrice
      };

    } else if (category === 'gym') {
      const { planType, startDate, endDate, timeSlot } = bookingData.gymBooking;
      
      if (planType === 'membership') {
        const plan = listing.gymDetails.plans.find(p => p.name === bookingData.gymBooking.planName);
        if (!plan) {
          return res.status(400).json({ message: 'Gym plan not available' });
        }
        totalPrice = plan.price;
      } else if (planType === 'timeSlot') {
        const slot = listing.gymDetails.timeSlots.find(s => 
          s.day === timeSlot.day && 
          s.startTime === timeSlot.startTime && 
          s.endTime === timeSlot.endTime
        );
        if (!slot) {
          return res.status(400).json({ message: 'Time slot not available' });
        }
        totalPrice = slot.price || 50; // Default price for time slots
      }

      bookingDetails.gymBooking = {
        planType,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        timeSlot,
        totalPrice
      };

    } else if (category === 'cafe') {
      const { tableNumber, reservationDate, reservationTime, duration, guests } = bookingData.cafeBooking;
      
      const table = listing.cafeDetails.tables.find(t => t.number === tableNumber);
      if (!table) {
        return res.status(400).json({ message: 'Table not available' });
      }

      totalPrice = table.price * duration;
      bookingDetails.cafeBooking = {
        tableNumber,
        reservationDate: new Date(reservationDate),
        reservationTime,
        duration,
        guests,
        totalPrice,
        specialRequests: bookingData.cafeBooking.specialRequests || '',
        contactPreference: bookingData.cafeBooking.contactPreference || 'email'
      };
    }

    // Create booking
    const booking = new Booking({
      user: req.user._id,
      listing: listingId,
      category,
      ...bookingDetails,
      payment: {
        amount: totalPrice,
        currency: 'USD',
        status: 'pending'
      }
    });

    await booking.save();

    // Populate listing details for response
    await booking.populate('listing', 'name category address');

    res.status(201).json({
      message: 'Booking created successfully',
      booking
    });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ message: 'Server error during booking creation' });
  }
});

// @route   GET /api/bookings
// @desc    Get user's bookings
// @access  Private (User only)
router.get('/', auth, authorize('user'), [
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
      .populate('listing', 'name category address images')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Booking.countDocuments(filter);

    res.json({
      bookings,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        hasNext: skip + bookings.length < total,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/bookings/:id
// @desc    Get single booking
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('user', 'name email')
      .populate('listing', 'name category address contact');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user has access to this booking
    if (booking.user._id.toString() !== req.user._id.toString() && 
        req.user.role !== 'owner') {
      return res.status(403).json({ message: 'Not authorized to view this booking' });
    }

    res.json(booking);
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/bookings/:id/cancel
// @desc    Cancel booking
// @access  Private
router.put('/:id/cancel', auth, [
  body('reason').optional().trim().isLength({ max: 200 }).withMessage('Reason cannot exceed 200 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const booking = await Booking.findById(req.params.id);
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user has access to cancel this booking
    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this booking' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    if (booking.status === 'completed') {
      return res.status(400).json({ message: 'Cannot cancel completed booking' });
    }

    booking.status = 'cancelled';
    booking.cancellationReason = req.body.reason || '';
    booking.cancelledAt = new Date();

    await booking.save();

    res.json({
      message: 'Booking cancelled successfully',
      booking
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ message: 'Server error during booking cancellation' });
  }
});

// @route   PUT /api/bookings/:id/status
// @desc    Update booking status (Owner only)
// @access  Private (Owner only)
router.put('/:id/status', auth, authorize('owner'), [
  body('status').isIn(['pending', 'confirmed', 'cancelled', 'completed']).withMessage('Invalid status')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const booking = await Booking.findById(req.params.id)
      .populate('listing');
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if owner has access to this booking's listing
    if (booking.listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }

    booking.status = req.body.status;
    if (req.body.status === 'cancelled') {
      booking.cancelledAt = new Date();
    }

    await booking.save();

    res.json({
      message: 'Booking status updated successfully',
      booking
    });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ message: 'Server error during status update' });
  }
});

// @route   GET /api/bookings/owner/listings/:listingId
// @desc    Get bookings for owner's listing
// @access  Private (Owner only)
router.get('/owner/listings/:listingId', auth, authorize('owner'), async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.listingId);
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to view bookings for this listing' });
    }

    const bookings = await Booking.find({ listing: req.params.listingId })
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('Get listing bookings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

