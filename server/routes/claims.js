const express = require('express');
const auth = require('../middleware/auth');
const FoodListing = require('../models/FoodListing');
const Claim = require('../models/Claim');

const router = express.Router();

// Delivery agents pool (in production this would be a DB collection)
const AGENTS = [
  { name: 'Ravi Kumar',   phone: '+91-9876543210', email: 'ravi@delivery.com' },
  { name: 'Priya Singh',  phone: '+91-9123456789', email: 'priya@delivery.com' },
  { name: 'Arjun Mehta',  phone: '+91-9988776655', email: 'arjun@delivery.com' },
  { name: 'Sunita Rao',   phone: '+91-9001122334', email: 'sunita@delivery.com' },
];

// POST /api/claims — claim a food listing (ngo only)
router.post('/', auth, async (req, res, next) => {
  try {
    if (req.user.role !== 'ngo') {
      return res.status(403).json({ error: 'Only NGOs can claim food listings' });
    }
    const { foodListingId } = req.body;
    if (!foodListingId) {
      return res.status(400).json({ error: 'foodListingId is required' });
    }
    const listing = await FoodListing.findById(foodListingId);
    if (!listing) return res.status(404).json({ error: 'Food listing not found' });
    if (listing.status !== 'available') {
      return res.status(409).json({ error: 'Food listing is no longer available' });
    }

    listing.status = 'claimed';
    await listing.save();

    // Auto-assign a random delivery agent
    const agent = AGENTS[Math.floor(Math.random() * AGENTS.length)];

    const claim = await Claim.create({
      foodListingId,
      claimedBy: req.user.id,
      status: 'pending',
      deliveryAgent: agent,
      deliveryUpdates: [{ status: 'pending', message: 'Claim received. Delivery agent assigned.' }],
    });

    return res.status(201).json(claim);
  } catch (err) {
    next(err);
  }
});

// GET /api/claims/my — get claims for the logged-in NGO
router.get('/my', auth, async (req, res, next) => {
  try {
    const claims = await Claim.find({ claimedBy: req.user.id })
      .populate('foodListingId')
      .sort({ createdAt: -1 });
    return res.status(200).json(claims);
  } catch (err) {
    next(err);
  }
});

// PATCH /api/claims/:id/status — update delivery status (agent/admin)
router.patch('/:id/status', auth, async (req, res, next) => {
  try {
    const { status, message } = req.body;
    const validStatuses = ['pending', 'picked_up', 'delivered'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    const claim = await Claim.findById(req.params.id);
    if (!claim) return res.status(404).json({ error: 'Claim not found' });

    claim.status = status;
    claim.deliveryUpdates.push({ status, message: message || `Status updated to ${status}` });
    await claim.save();
    return res.status(200).json(claim);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
