const express = require('express');
const auth = require('../middleware/auth');
const FoodListing = require('../models/FoodListing');

const router = express.Router();

// GET /api/csr/metrics
router.get('/metrics', auth, async (req, res, next) => {
  try {
    const claimed = await FoodListing.find({ status: 'claimed' });
    const totalFoodSaved = claimed.reduce((sum, l) => sum + l.quantity, 0); // kg
    const peopleFed = Math.round(totalFoodSaved / 0.5);   // ~0.5 kg per meal
    const co2Reduced = +(totalFoodSaved * 2.5).toFixed(2); // ~2.5 kg CO2 per kg food
    return res.status(200).json({ totalFoodSaved, peopleFed, co2Reduced });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
