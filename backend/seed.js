const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');
const Listing = require('./models/Listing');
const Booking = require('./models/Booking');
const Review = require('./models/Review');

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/hotelBooking/newmajor/')
  .then(() => console.log('Connected to MongoDB for seeding'))
  .catch(err => console.error('MongoDB connection error:', err));

// Sample data
const sampleUsers = [
  {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'password123',
    role: 'user',
    phone: '+1234567890',
    address: {
      street: '123 Main St',
      city: 'New York',
      state: 'NY',
      zipCode: '10001',
      country: 'USA'
    }
  },
  {
    name: 'Jane Smith',
    email: 'jane@example.com',
    password: 'password123',
    role: 'user',
    phone: '+1234567891',
    address: {
      street: '456 Oak Ave',
      city: 'Los Angeles',
      state: 'CA',
      zipCode: '90210',
      country: 'USA'
    }
  },
  {
    name: 'Hotel Owner',
    email: 'hotel@example.com',
    password: 'password123',
    role: 'owner',
    phone: '+1234567892',
    address: {
      street: '789 Business Blvd',
      city: 'Miami',
      state: 'FL',
      zipCode: '33101',
      country: 'USA'
    }
  },
  {
    name: 'Gym Owner',
    email: 'gym@example.com',
    password: 'password123',
    role: 'owner',
    phone: '+1234567893',
    address: {
      street: '321 Fitness St',
      city: 'Chicago',
      state: 'IL',
      zipCode: '60601',
      country: 'USA'
    }
  },
  {
    name: 'Cafe Owner',
    email: 'cafe@example.com',
    password: 'password123',
    role: 'owner',
    phone: '+1234567894',
    address: {
      street: '654 Coffee Lane',
      city: 'Seattle',
      state: 'WA',
      zipCode: '98101',
      country: 'USA'
    }
  }
];

const sampleListings = [
  {
    category: 'hotel',
    name: 'Grand Plaza Hotel',
    description: 'Luxurious hotel in the heart of downtown with world-class amenities and exceptional service.',
    address: {
      street: '100 Downtown Plaza',
      city: 'Miami',
      state: 'FL',
      zipCode: '33101',
      country: 'USA',
      coordinates: { lat: 25.7617, lng: -80.1918 }
    },
    contact: {
      phone: '+13055551234',
      email: 'info@grandplaza.com',
      website: 'https://grandplaza.com'
    },
    images: [
      {
        url: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800',
        publicId: 'sample_hotel_1',
        caption: 'Hotel Exterior'
      },
      {
        url: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=800',
        publicId: 'sample_hotel_2',
        caption: 'Lobby'
      }
    ],
    amenities: ['WiFi', 'Pool', 'Spa', 'Restaurant', 'Gym', 'Parking'],
    hotelDetails: {
      rooms: [
        {
          type: 'Standard Room',
          price: 150,
          capacity: 2,
          amenities: ['WiFi', 'TV', 'Mini Bar'],
          images: ['https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800']
        },
        {
          type: 'Deluxe Suite',
          price: 300,
          capacity: 4,
          amenities: ['WiFi', 'TV', 'Mini Bar', 'Balcony', 'Jacuzzi'],
          images: ['https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=800']
        }
      ],
      policies: {
        checkIn: '3:00 PM',
        checkOut: '11:00 AM',
        cancellation: 'Free cancellation up to 24 hours before check-in',
        petPolicy: 'Pets allowed with additional fee'
      }
    }
  },
  {
    category: 'gym',
    name: 'FitLife Gym',
    description: 'State-of-the-art fitness center with modern equipment and expert trainers.',
    address: {
      street: '200 Fitness Ave',
      city: 'Chicago',
      state: 'IL',
      zipCode: '60601',
      country: 'USA',
      coordinates: { lat: 41.8781, lng: -87.6298 }
    },
    contact: {
      phone: '+13125551234',
      email: 'info@fitlifegym.com',
      website: 'https://fitlifegym.com'
    },
    images: [
      {
        url: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800',
        publicId: 'sample_gym_1',
        caption: 'Main Gym Floor'
      },
      {
        url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800',
        publicId: 'sample_gym_2',
        caption: 'Weight Training Area'
      }
    ],
    amenities: ['Locker Rooms', 'Showers', 'Sauna', 'Parking', 'Personal Training'],
    gymDetails: {
      plans: [
        {
          name: 'Basic Monthly',
          duration: '1 month',
          price: 50,
          features: ['Gym Access', 'Locker Room', 'Basic Equipment']
        },
        {
          name: 'Premium Monthly',
          duration: '1 month',
          price: 80,
          features: ['Gym Access', 'Locker Room', 'All Equipment', 'Group Classes']
        },
        {
          name: 'Annual Membership',
          duration: '12 months',
          price: 500,
          features: ['Gym Access', 'Locker Room', 'All Equipment', 'Group Classes', 'Personal Training']
        }
      ],
      timeSlots: [
        {
          day: 'Monday',
          startTime: '06:00',
          endTime: '22:00',
          maxCapacity: 50
        },
        {
          day: 'Tuesday',
          startTime: '06:00',
          endTime: '22:00',
          maxCapacity: 50
        }
      ],
      equipment: ['Treadmills', 'Weight Machines', 'Free Weights', 'Cardio Equipment', 'Yoga Mats'],
      facilities: ['Locker Rooms', 'Showers', 'Sauna', 'Parking']
    }
  },
  {
    category: 'cafe',
    name: 'Brew & Bites Cafe',
    description: 'Cozy neighborhood cafe serving artisanal coffee and fresh pastries.',
    address: {
      street: '300 Coffee St',
      city: 'Seattle',
      state: 'WA',
      zipCode: '98101',
      country: 'USA',
      coordinates: { lat: 47.6062, lng: -122.3321 }
    },
    contact: {
      phone: '+12065551234',
      email: 'info@brewbites.com',
      website: 'https://brewbites.com'
    },
    images: [
      {
        url: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800',
        publicId: 'sample_cafe_1',
        caption: 'Cafe Interior'
      },
      {
        url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=800',
        publicId: 'sample_cafe_2',
        caption: 'Coffee Bar'
      }
    ],
    amenities: ['WiFi', 'Outdoor Seating', 'Pet Friendly', 'Parking'],
    cafeDetails: {
      menu: [
        {
          category: 'Beverages',
          items: [
            {
              name: 'Espresso',
              price: 3.50,
              description: 'Rich and bold espresso shot',
              image: 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?w=400'
            },
            {
              name: 'Cappuccino',
              price: 4.50,
              description: 'Espresso with steamed milk and foam',
              image: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=400'
            }
          ]
        },
        {
          category: 'Pastries',
          items: [
            {
              name: 'Croissant',
              price: 3.00,
              description: 'Buttery, flaky croissant',
              image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=400'
            },
            {
              name: 'Muffin',
              price: 2.50,
              description: 'Fresh baked muffin of the day',
              image: 'https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=400'
            }
          ]
        }
      ],
      tables: [
        {
          number: 'T1',
          capacity: 2,
          location: 'Indoor',
          price: 5
        },
        {
          number: 'T2',
          capacity: 4,
          location: 'Indoor',
          price: 10
        },
        {
          number: 'T3',
          capacity: 2,
          location: 'Outdoor',
          price: 8
        }
      ],
      operatingHours: {
        monday: { open: '07:00', close: '19:00' },
        tuesday: { open: '07:00', close: '19:00' },
        wednesday: { open: '07:00', close: '19:00' },
        thursday: { open: '07:00', close: '19:00' },
        friday: { open: '07:00', close: '20:00' },
        saturday: { open: '08:00', close: '20:00' },
        sunday: { open: '08:00', close: '18:00' }
      }
    }
  }
];

// Seed function
const seedDatabase = async () => {
  try {
    console.log('Starting database seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Listing.deleteMany({});
    await Booking.deleteMany({});
    await Review.deleteMany({});

    console.log('Cleared existing data');

    // Create users
    const users = [];
    for (const userData of sampleUsers) {
      const user = new User(userData);
      await user.save();
      users.push(user);
      console.log(`Created user: ${user.name}`);
    }

    // Create listings
    const listings = [];
    for (let i = 0; i < sampleListings.length; i++) {
      const listingData = sampleListings[i];
      const owner = users.find(u => u.role === 'owner');
      listingData.owner = owner._id;
      
      const listing = new Listing(listingData);
      await listing.save();
      listings.push(listing);
      console.log(`Created listing: ${listing.name}`);
    }

    // Create sample bookings
    const bookings = [];
    const user1 = users.find(u => u.role === 'user');
    const user2 = users.find(u => u.role === 'user' && u.email === 'jane@example.com');
    
    // Hotel booking
    const hotelListing = listings.find(l => l.category === 'hotel');
    if (hotelListing && user1) {
      const hotelBooking = new Booking({
        user: user1._id,
        listing: hotelListing._id,
        category: 'hotel',
        status: 'confirmed',
        hotelBooking: {
          roomType: 'Standard Room',
          checkIn: new Date('2024-02-15'),
          checkOut: new Date('2024-02-17'),
          guests: 2,
          totalPrice: 300
        },
        payment: {
          method: 'card',
          status: 'paid',
          amount: 300,
          currency: 'USD'
        }
      });
      await hotelBooking.save();
      bookings.push(hotelBooking);
      console.log('Created hotel booking');
    }

    // Gym booking
    const gymListing = listings.find(l => l.category === 'gym');
    if (gymListing && user2) {
      const gymBooking = new Booking({
        user: user2._id,
        listing: gymListing._id,
        category: 'gym',
        status: 'confirmed',
        gymBooking: {
          planType: 'membership',
          startDate: new Date('2024-02-01'),
          endDate: new Date('2024-03-01'),
          totalPrice: 50
        },
        payment: {
          method: 'card',
          status: 'paid',
          amount: 50,
          currency: 'USD'
        }
      });
      await gymBooking.save();
      bookings.push(gymBooking);
      console.log('Created gym booking');
    }

    // Cafe booking
    const cafeListing = listings.find(l => l.category === 'cafe');
    if (cafeListing && user1) {
      const cafeBooking = new Booking({
        user: user1._id,
        listing: cafeListing._id,
        category: 'cafe',
        status: 'confirmed',
        cafeBooking: {
          tableNumber: 'T1',
          reservationDate: new Date('2024-02-20'),
          reservationTime: '14:00',
          duration: 2,
          guests: 2,
          totalPrice: 10,
          contactPreference: 'email'
        },
        payment: {
          method: 'card',
          status: 'paid',
          amount: 10,
          currency: 'USD'
        }
      });
      await cafeBooking.save();
      bookings.push(cafeBooking);
      console.log('Created cafe booking');
    }

    // Create sample reviews
    if (bookings.length > 0) {
      const review1 = new Review({
        user: user1._id,
        listing: hotelListing._id,
        booking: bookings[0]._id,
        rating: 5,
        title: 'Excellent stay!',
        comment: 'Great hotel with amazing service and comfortable rooms. Highly recommended!',
        categoryRatings: {
          cleanliness: 5,
          location: 5,
          service: 5,
          value: 4
        },
        isVerified: true
      });
      await review1.save();
      console.log('Created hotel review');

      const review2 = new Review({
        user: user2._id,
        listing: gymListing._id,
        booking: bookings[1]._id,
        rating: 4,
        title: 'Great gym!',
        comment: 'Well-equipped gym with friendly staff. Good value for money.',
        categoryRatings: {
          equipment: 5,
          atmosphere: 4,
          staff: 4
        },
        isVerified: true
      });
      await review2.save();
      console.log('Created gym review');
    }

    console.log('Database seeding completed successfully!');
    console.log(`Created ${users.length} users, ${listings.length} listings, ${bookings.length} bookings, and 2 reviews`);

  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    mongoose.connection.close();
  }
};

// Run seeding
seedDatabase();

