const mongoose = require('mongoose');

const foodListingSchema = new mongoose.Schema({
  foodName:    { type: String, required: true },
  quantity:    { type: Number, required: true, min: 0 },
  expiryTime:  { type: Date, required: true },
  location:    { type: String, required: true },
  coordinates: {
    lat: { type: Number },
    lng: { type: Number },
  },
  status:      { type: String, enum: ['available', 'claimed'], default: 'available' },
  disposition: { type: String, enum: ['donate', 'sell'], default: 'donate' },
  discount:    { type: Number, default: 0 }, // % discount if selling
  postedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt:   { type: Date, default: Date.now }
});

module.exports = mongoose.model('FoodListing', foodListingSchema);
