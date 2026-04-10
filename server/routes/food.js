const express = require('express');
const axios = require('axios');
const auth = require('../middleware/auth');
const FoodListing = require('../models/FoodListing');

const router = express.Router();

// POST /api/food — create a food listing (restaurant only)
router.post('/', auth, async (req, res, next) => {
  try {
    if (req.user.role !== 'restaurant') {
      return res.status(403).json({ error: 'Only restaurants can post food listings' });
    }
    const { foodName, quantity, expiryTime, location, coordinates, disposition, discount } = req.body;
    if (!foodName || quantity == null || !expiryTime || !location) {
      return res.status(400).json({ error: 'foodName, quantity, expiryTime, and location are required' });
    }
    const listing = await FoodListing.create({
      foodName, quantity, expiryTime, location,
      coordinates: coordinates || {},
      disposition: disposition || 'donate',
      discount: disposition === 'sell' ? (discount || 0) : 0,
      status: 'available',
      postedBy: req.user.id,
    });
    return res.status(201).json(listing);
  } catch (err) {
    next(err);
  }
});

// GET /api/food — get all available listings
router.get('/', auth, async (req, res, next) => {
  try {
    const listings = await FoodListing.find({ status: 'available' }).populate('postedBy', 'name');
    return res.status(200).json(listings);
  } catch (err) {
    next(err);
  }
});

// GET /api/food/all — get all listings (admin)
router.get('/all', auth, async (req, res, next) => {
  try {
    const listings = await FoodListing.find({}).populate('postedBy', 'name').sort({ createdAt: -1 });
    return res.status(200).json(listings);
  } catch (err) {
    next(err);
  }
});

// POST /api/food/predict — proxy to ML service
router.post('/predict', auth, async (req, res, next) => {
  try {
    const { day_of_week, previous_quantity, demand } = req.body;
    const mlUrl = process.env.ML_SERVICE_URL || 'http://localhost:8000';
    const response = await axios.post(`${mlUrl}/predict`, { day_of_week, previous_quantity, demand });
    return res.status(200).json(response.data);
  } catch (err) {
    if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND' || (err.response && err.response.status >= 500)) {
      return res.status(502).json({ error: 'ML service unavailable' });
    }
    next(err);
  }
});

module.exports = router;
