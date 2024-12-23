const mongoose = require('mongoose');

const seatSchema = new mongoose.Schema({
  layoutId: { type: mongoose.Schema.Types.ObjectId, ref: 'SeatLayout', required: true },
  row: { type: Number, required: true }, 
  column: { type: Number, required: true }, 
  type: { type: String, enum: ['recliner', 'regular', 'balcony'], required: true },
  section: { type: String, required: true }, 
  isAvailable: { type: Boolean, default: true }, 
}, { timestamps: true });

module.exports = mongoose.model('Seat', seatSchema);
