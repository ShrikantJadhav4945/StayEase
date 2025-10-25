const mongoose = require('mongoose');

const listingSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    enum: ['hotel', 'gym', 'cafe'],
    required: true
  },
  name: {
    type: String,
    required: [true, 'Business name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    zipCode: { type: String, required: true },
    country: { type: String, required: true },
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  contact: {
    phone: { type: String, required: true },
    email: { type: String, required: true },
    website: String
  },
  images: [{
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    caption: String
  }],
  amenities: [String],
  rating: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  // Hotel-specific fields
  hotelDetails: {
    rooms: [{
      type: { type: String, required: true }, // Single, Double, Suite, etc.
      price: { type: Number, required: true },
      capacity: { type: Number, required: true },
      amenities: [String],
      images: [String]
    }],
    policies: {
      checkIn: String,
      checkOut: String,
      cancellation: String,
      petPolicy: String
    }
  },
  // Gym-specific fields
  gymDetails: {
    plans: [{
      name: { type: String, required: true },
      duration: { type: String, required: true }, // 1 month, 3 months, etc.
      price: { type: Number, required: true },
      features: [String]
    }],
    timeSlots: [{
      day: { type: String, required: true },
      startTime: { type: String, required: true },
      endTime: { type: String, required: true },
      maxCapacity: { type: Number, required: true }
    }],
    equipment: [String],
    facilities: [String]
  },
  // Cafe-specific fields
  cafeDetails: {
    menu: [{
      category: { type: String, required: true },
      items: [{
        name: { type: String, required: true },
        price: { type: Number, required: true },
        description: String,
        image: String
      }]
    }],
    tables: [{
      number: { type: String, required: true },
      capacity: { type: Number, required: true },
      location: String, // Indoor, Outdoor, etc.
      price: { type: Number, required: true }
    }],
    operatingHours: {
      monday: { open: String, close: String },
      tuesday: { open: String, close: String },
      wednesday: { open: String, close: String },
      thursday: { open: String, close: String },
      friday: { open: String, close: String },
      saturday: { open: String, close: String },
      sunday: { open: String, close: String }
    }
  }
}, {
  timestamps: true
});

// Index for search functionality
listingSchema.index({ 
  name: 'text', 
  description: 'text', 
  'address.city': 'text' 
});

// Index for location-based queries
listingSchema.index({ 
  'address.coordinates': '2dsphere' 
});

// Virtual for full address
listingSchema.virtual('fullAddress').get(function() {
  return `${this.address.street}, ${this.address.city}, ${this.address.state} ${this.address.zipCode}, ${this.address.country}`;
});

module.exports = mongoose.model('Listing', listingSchema);

