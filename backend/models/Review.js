const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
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
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5']
  },
  title: {
    type: String,
    required: [true, 'Review title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  comment: {
    type: String,
    required: [true, 'Review comment is required'],
    trim: true,
    maxlength: [500, 'Comment cannot exceed 500 characters']
  },
  // Category-specific ratings
  categoryRatings: {
    // Hotel ratings
    cleanliness: { type: Number, min: 1, max: 5 },
    location: { type: Number, min: 1, max: 5 },
    service: { type: Number, min: 1, max: 5 },
    value: { type: Number, min: 1, max: 5 },
    
    // Gym ratings
    equipment: { type: Number, min: 1, max: 5 },
    atmosphere: { type: Number, min: 1, max: 5 },
    staff: { type: Number, min: 1, max: 5 },
    
    // Cafe ratings
    food: { type: Number, min: 1, max: 5 },
    ambiance: { type: Number, min: 1, max: 5 },
    speed: { type: Number, min: 1, max: 5 }
  },
  images: [{
    url: String,
    caption: String
  }],
  isVerified: {
    type: Boolean,
    default: false
  },
  ownerResponse: {
    comment: String,
    respondedAt: Date
  },
  helpful: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    helpful: Boolean
  }],
  isPublic: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Compound index to ensure one review per booking
reviewSchema.index({ booking: 1 }, { unique: true });

// Index for listing reviews
reviewSchema.index({ listing: 1, createdAt: -1 });

// Index for user reviews
reviewSchema.index({ user: 1, createdAt: -1 });

// Pre-save middleware to update listing rating
reviewSchema.post('save', async function() {
  try {
    const Listing = mongoose.model('Listing');
    const listing = await Listing.findById(this.listing);
    
    if (listing) {
      const reviews = await mongoose.model('Review').find({ 
        listing: this.listing,
        isPublic: true 
      });
      
      if (reviews.length > 0) {
        const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
        listing.rating.average = Math.round((totalRating / reviews.length) * 10) / 10;
        listing.rating.count = reviews.length;
        await listing.save();
      }
    }
  } catch (error) {
    console.error('Error updating listing rating:', error);
  }
});

// Pre-remove middleware to update listing rating
reviewSchema.post('remove', async function() {
  try {
    const Listing = mongoose.model('Listing');
    const listing = await Listing.findById(this.listing);
    
    if (listing) {
      const reviews = await mongoose.model('Review').find({ 
        listing: this.listing,
        isPublic: true 
      });
      
      if (reviews.length > 0) {
        const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
        listing.rating.average = Math.round((totalRating / reviews.length) * 10) / 10;
        listing.rating.count = reviews.length;
      } else {
        listing.rating.average = 0;
        listing.rating.count = 0;
      }
      
      await listing.save();
    }
  } catch (error) {
    console.error('Error updating listing rating after removal:', error);
  }
});

module.exports = mongoose.model('Review', reviewSchema);

