const express = require('express');
const { body, validationResult, query } = require('express-validator');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const Listing = require('../models/Listing');
const { auth, authorize } = require('../middleware/auth');

const router = express.Router();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Configure multer for image uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'), false);
    }
  }
});

// @route   GET /api/listings
// @desc    Get all listings with filters
// @access  Public
router.get('/', [
  query('category').optional().isIn(['hotel', 'gym', 'cafe']),
  query('city').optional().trim(),
  query('minPrice').optional().isNumeric(),
  query('maxPrice').optional().isNumeric(),
  query('rating').optional().isNumeric().isFloat({ min: 1, max: 5 }),
  query('search').optional().trim(),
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

    const {
      category,
      city,
      minPrice,
      maxPrice,
      rating,
      search,
      page = 1,
      limit = 10
    } = req.query;

    // Build filter object
    const filter = { isActive: true };

    if (category) filter.category = category;
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (rating) filter['rating.average'] = { $gte: parseFloat(rating) };

    // Build search query
    let searchQuery = {};
    if (search) {
      searchQuery = {
        $or: [
          { name: new RegExp(search, 'i') },
          { description: new RegExp(search, 'i') },
          { 'address.city': new RegExp(search, 'i') }
        ]
      };
    }

    // Price filtering based on category
    if (minPrice || maxPrice) {
      const priceFilter = {};
      if (minPrice) priceFilter.$gte = parseFloat(minPrice);
      if (maxPrice) priceFilter.$lte = parseFloat(maxPrice);

      if (category === 'hotel') {
        filter['hotelDetails.rooms.price'] = priceFilter;
      } else if (category === 'gym') {
        filter['gymDetails.plans.price'] = priceFilter;
      } else if (category === 'cafe') {
        filter['cafeDetails.tables.price'] = priceFilter;
      }
    }

    const finalFilter = { ...filter, ...searchQuery };

    // Execute query with pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    const listings = await Listing.find(finalFilter)
      .populate('owner', 'name email')
      .sort({ 'rating.average': -1, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Listing.countDocuments(finalFilter);

    res.json({
      listings,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        total,
        hasNext: skip + listings.length < total,
        hasPrev: parseInt(page) > 1
      }
    });
  } catch (error) {
    console.error('Get listings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/listings/:id
// @desc    Get single listing
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id)
      .populate('owner', 'name email phone')
      .populate({
        path: 'reviews',
        populate: {
          path: 'user',
          select: 'name avatar'
        }
      });

    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    res.json(listing);
  } catch (error) {
    console.error('Get listing error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/listings
// @desc    Create new listing
// @access  Private (Owner only)
router.post('/', auth, authorize('owner'), upload.array('images', 10), [
  body('category').isIn(['hotel', 'gym', 'cafe']).withMessage('Invalid category'),
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters'),
  body('description').trim().isLength({ min: 10, max: 1000 }).withMessage('Description must be 10-1000 characters'),
  body('address.street').trim().notEmpty().withMessage('Street address is required'),
  body('address.city').trim().notEmpty().withMessage('City is required'),
  body('address.state').trim().notEmpty().withMessage('State is required'),
  body('address.zipCode').trim().notEmpty().withMessage('Zip code is required'),
  body('address.country').trim().notEmpty().withMessage('Country is required'),
  body('contact.phone').trim().notEmpty().withMessage('Phone is required'),
  body('contact.email').isEmail().withMessage('Valid email is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const listingData = req.body;
    listingData.owner = req.user._id;

    // Upload images to Cloudinary
    const images = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        try {
          const result = await cloudinary.uploader.upload(
            `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
            {
              folder: 'stayease/listings',
              transformation: [
                { width: 800, height: 600, crop: 'fill' },
                { quality: 'auto' }
              ]
            }
          );
          
          images.push({
            url: result.secure_url,
            publicId: result.public_id,
            caption: file.originalname
          });
        } catch (uploadError) {
          console.error('Image upload error:', uploadError);
        }
      }
    }
    
    listingData.images = images;

    const listing = new Listing(listingData);
    await listing.save();

    res.status(201).json({
      message: 'Listing created successfully',
      listing
    });
  } catch (error) {
    console.error('Create listing error:', error);
    res.status(500).json({ message: 'Server error during listing creation' });
  }
});

// @route   PUT /api/listings/:id
// @desc    Update listing
// @access  Private (Owner only)
router.put('/:id', auth, authorize('owner'), upload.array('images', 10), async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to update this listing' });
    }

    // Handle new image uploads
    if (req.files && req.files.length > 0) {
      const newImages = [];
      for (const file of req.files) {
        try {
          const result = await cloudinary.uploader.upload(
            `data:${file.mimetype};base64,${file.buffer.toString('base64')}`,
            {
              folder: 'stayease/listings',
              transformation: [
                { width: 800, height: 600, crop: 'fill' },
                { quality: 'auto' }
              ]
            }
          );
          
          newImages.push({
            url: result.secure_url,
            publicId: result.public_id,
            caption: file.originalname
          });
        } catch (uploadError) {
          console.error('Image upload error:', uploadError);
        }
      }
      
      // Add new images to existing ones
      listing.images = [...listing.images, ...newImages];
    }

    // Update other fields
    const updateData = req.body;
    Object.keys(updateData).forEach(key => {
      if (key !== 'images' && updateData[key] !== undefined) {
        listing[key] = updateData[key];
      }
    });

    await listing.save();

    res.json({
      message: 'Listing updated successfully',
      listing
    });
  } catch (error) {
    console.error('Update listing error:', error);
    res.status(500).json({ message: 'Server error during listing update' });
  }
});

// @route   DELETE /api/listings/:id
// @desc    Delete listing
// @access  Private (Owner only)
router.delete('/:id', auth, authorize('owner'), async (req, res) => {
  try {
    const listing = await Listing.findById(req.params.id);
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }

    if (listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to delete this listing' });
    }

    // Delete images from Cloudinary
    for (const image of listing.images) {
      try {
        await cloudinary.uploader.destroy(image.publicId);
      } catch (error) {
        console.error('Error deleting image:', error);
      }
    }

    await Listing.findByIdAndDelete(req.params.id);

    res.json({ message: 'Listing deleted successfully' });
  } catch (error) {
    console.error('Delete listing error:', error);
    res.status(500).json({ message: 'Server error during listing deletion' });
  }
});

// @route   GET /api/listings/owner/my-listings
// @desc    Get owner's listings
// @access  Private (Owner only)
router.get('/owner/my-listings', auth, authorize('owner'), async (req, res) => {
  try {
    const listings = await Listing.find({ owner: req.user._id })
      .sort({ createdAt: -1 });

    res.json(listings);
  } catch (error) {
    console.error('Get owner listings error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

