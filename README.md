# StayEase+ - Full-Stack MERN Web Application

StayEase+ is a comprehensive booking platform that connects customers with hotels, gyms, and cafes. Built with the MERN stack (MongoDB, Express.js, React, Node.js), it provides separate dashboards for customers and business owners with role-based authentication and secure payment processing.

## 🚀 Features

### Authentication & Authorization
- JWT-based authentication with secure password encryption (bcrypt)
- Role-based access control for Users and Business Owners
- Protected routes and separate dashboards
- Profile management and preferences

### User Dashboard
- Browse and search Hotels, Gyms, and Cafés by location, rating, and price
- Book hotel rooms with check-in/check-out dates
- Gym membership plans and time slot bookings
- Café table reservations with pre-booking contact options
- View past and ongoing bookings
- Add and view ratings/reviews
- Edit profile and logout functionality

### Owner Dashboard
- Manage business category (Hotel/Gym/Café) and listings
- Add new listings with name, description, address, price, and multiple images
- Cloudinary integration for image uploads
- Edit or delete listings and manage availability
- View all bookings and respond to customer reviews
- Business analytics and revenue tracking

### Category-Specific Features

#### Hotel Module
- Multiple room types with per-night pricing
- Date availability management
- Detailed hotel pages with image galleries
- User reviews and ratings

#### Gym Module
- Membership plans and time slot management
- Equipment and facility listings
- Booking system for plans and slots

#### Café Module
- Menu display with categories and items
- Table reservation system
- Operating hours management
- Pre-booking contact preferences

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM for MongoDB
- **JWT** - Authentication
- **bcryptjs** - Password hashing
- **Cloudinary** - Image storage
- **Multer** - File upload handling
- **Express Validator** - Input validation
- **Helmet** - Security middleware
- **Express Rate Limit** - Rate limiting

### Frontend
- **React 18** - UI library
- **Vite** - Build tool and dev server
- **React Router DOM** - Client-side routing
- **Tailwind CSS** - Styling framework
- **Axios** - HTTP client
- **React Hook Form** - Form handling
- **React Hot Toast** - Notifications
- **Lucide React** - Icons
- **Date-fns** - Date utilities

## 📁 Project Structure

```
stayease-plus/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   ├── Listing.js
│   │   ├── Booking.js
│   │   └── Review.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── listings.js
│   │   ├── bookings.js
│   │   ├── reviews.js
│   │   └── users.js
│   ├── middleware/
│   │   └── auth.js
│   ├── server.js
│   └── seed.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── pages/
│   │   ├── utils/
│   │   └── App.jsx
│   ├── public/
│   └── package.json
├── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or MongoDB Atlas)
- Cloudinary account (for image uploads)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd stayease-plus
   ```

2. **Install dependencies**
   ```bash
   # Install root dependencies
   npm install
   
   # Install frontend dependencies
   cd frontend
   npm install
   cd ..
   ```

3. **Environment Setup**
   Create a `.env` file in the root directory:
   ```env
   MONGO_URI=mongodb://localhost:27017/hotelBooking/newmajor/
   JWT_SECRET=70810beb621c957691dbc9b6330a5cf262cf300984377950a50b8250df671029
   CLOUDINARY_URL=cloudinary://659492313641547:6pC_pFG_FF53Tr4uAp_qxnYyTfQ@dbvud0bl9
   PORT=5000
   NODE_ENV=development
   ```

4. **Database Setup**
   ```bash
   # Start MongoDB (if running locally)
   mongod
   
   # Seed the database with sample data
   npm run seed
   ```

5. **Start the application**
   ```bash
   # Start both backend and frontend concurrently
   npm run dev
   
   # Or start them separately:
   # Backend (Terminal 1)
   npm run server
   
   # Frontend (Terminal 2)
   npm run client
   ```

6. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile

### Listings
- `GET /api/listings` - Get all listings (with filters)
- `GET /api/listings/:id` - Get single listing
- `POST /api/listings` - Create listing (Owner only)
- `PUT /api/listings/:id` - Update listing (Owner only)
- `DELETE /api/listings/:id` - Delete listing (Owner only)
- `GET /api/listings/owner/my-listings` - Get owner's listings

### Bookings
- `POST /api/bookings` - Create booking (User only)
- `GET /api/bookings` - Get user's bookings
- `GET /api/bookings/:id` - Get single booking
- `PUT /api/bookings/:id/cancel` - Cancel booking
- `PUT /api/bookings/:id/status` - Update booking status (Owner only)

### Reviews
- `POST /api/reviews` - Create review (User only)
- `GET /api/reviews/listing/:id` - Get listing reviews
- `GET /api/reviews/user/my-reviews` - Get user's reviews
- `PUT /api/reviews/:id` - Update review
- `DELETE /api/reviews/:id` - Delete review

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update user profile
- `GET /api/users/dashboard` - Get user dashboard data
- `GET /api/users/owner/dashboard` - Get owner dashboard data

## 🔐 Authentication Flow

1. **Registration**: Users can register as either 'user' or 'owner'
2. **Login**: JWT token is generated and stored in localStorage
3. **Protected Routes**: Routes are protected based on user role
4. **Token Refresh**: Tokens are automatically refreshed on API calls

## 🎨 UI/UX Features

- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Modern UI**: Clean, intuitive interface with smooth animations
- **Category Cards**: Visual representation of different business types
- **Search & Filters**: Advanced filtering and search capabilities
- **Image Galleries**: High-quality image displays with lazy loading
- **Real-time Updates**: Live notifications and status updates

## 🚀 Deployment

### Backend Deployment (Heroku/Railway)
1. Set up environment variables in your hosting platform
2. Connect your GitHub repository
3. Deploy the backend

### Frontend Deployment (Vercel/Netlify)
1. Build the frontend: `npm run build`
2. Deploy the `dist` folder to your hosting platform
3. Set up environment variables for API URL

### Database (MongoDB Atlas)
1. Create a MongoDB Atlas cluster
2. Update the `MONGO_URI` in your environment variables
3. Configure network access and database user

## 🧪 Testing

```bash
# Run backend tests
npm test

# Run frontend tests
cd frontend
npm test
```

## 📝 Sample Data

The application comes with seeded data including:
- Sample users (both customers and owners)
- Sample listings (hotels, gyms, cafes)
- Sample bookings and reviews
- Complete business profiles with images

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support, email support@stayease.com or create an issue in the repository.

## 🔮 Future Enhancements

- [ ] Real-time chat between users and owners
- [ ] Mobile app (React Native)
- [ ] Advanced analytics dashboard
- [ ] Payment gateway integration
- [ ] Multi-language support
- [ ] Social media integration
- [ ] AI-powered recommendations
- [ ] Video call bookings
- [ ] Loyalty program
- [ ] Advanced search with AI

---

**StayEase+** - Your Gateway to Amazing Experiences! 🚀

