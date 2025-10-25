const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  listing: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Listing',
    required: true
  },
  category: {
    type: String,
    enum: ['hotel', 'gym', 'cafe'],
    required: true
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed'],
    default: 'pending'
  },
  // Hotel booking details
  hotelBooking: {
    roomType: String,
    checkIn: Date,
    checkOut: Date,
    guests: Number,
    totalPrice: Number,
    specialRequests: String
  },
  // Gym booking details
  gymBooking: {
    planType: String, // membership plan or time slot
    startDate: Date,
    endDate: Date,
    timeSlot: {
      day: String,
      startTime: String,
      endTime: String
    },
    totalPrice: Number
  },
  // Cafe booking details
  cafeBooking: {
    tableNumber: String,
    reservationDate: Date,
    reservationTime: String,
    duration: Number, // in hours
    guests: Number,
    totalPrice: Number,
    specialRequests: String,
    contactPreference: {
      type: String,
      enum: ['email', 'phone', 'sms'],
      default: 'email'
    }
  },
  payment: {
    method: {
      type: String,
      enum: ['card', 'cash', 'online'],
      default: 'online'
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending'
    },
    transactionId: String,
    amount: Number,
    currency: {
      type: String,
      default: 'USD'
    }
  },
  notes: String,
  cancellationReason: String,
  cancelledAt: Date
}, {
  timestamps: true
});

// Index for user bookings
bookingSchema.index({ user: 1, createdAt: -1 });

// Index for listing bookings
bookingSchema.index({ listing: 1, createdAt: -1 });

// Index for date-based queries
bookingSchema.index({ 
  'hotelBooking.checkIn': 1,
  'hotelBooking.checkOut': 1 
});

// Virtual for booking duration (hotel)
bookingSchema.virtual('duration').get(function() {
  if (this.category === 'hotel' && this.hotelBooking.checkIn && this.hotelBooking.checkOut) {
    const diffTime = Math.abs(this.hotelBooking.checkOut - this.hotelBooking.checkIn);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  }
  return null;
});

// Method to check if booking is active
bookingSchema.methods.isActive = function() {
  const now = new Date();
  
  if (this.category === 'hotel') {
    return this.hotelBooking.checkIn <= now && this.hotelBooking.checkOut > now;
  } else if (this.category === 'gym') {
    return this.gymBooking.startDate <= now && this.gymBooking.endDate > now;
  } else if (this.category === 'cafe') {
    const bookingDateTime = new Date(this.cafeBooking.reservationDate);
    const bookingTime = this.cafeBooking.reservationTime.split(':');
    bookingDateTime.setHours(parseInt(bookingTime[0]), parseInt(bookingTime[1]));
    
    const endDateTime = new Date(bookingDateTime);
    endDateTime.setHours(endDateTime.getHours() + this.cafeBooking.duration);
    
    return bookingDateTime <= now && endDateTime > now;
  }
  
  return false;
};

module.exports = mongoose.model('Booking', bookingSchema);

