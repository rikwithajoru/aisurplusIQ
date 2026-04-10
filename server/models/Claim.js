const mongoose = require('mongoose');

const claimSchema = new mongoose.Schema({
  foodListingId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodListing', required: true },
  claimedBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status:        { type: String, enum: ['pending', 'picked_up', 'delivered'], default: 'pending' },
  deliveryAgent: {
    name:  { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
  },
  deliveryUpdates: [{
    status:    { type: String },
    message:   { type: String },
    timestamp: { type: Date, default: Date.now },
  }],
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Claim', claimSchema);
