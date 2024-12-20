const mongoose = require("mongoose");

const screenSchema = new mongoose.Schema({
  screenNumber: {
    type: String,
    required: true,
  },
  movieTheaterId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'MovieTheater', // Reference to the movie theater collection
  },
  // resolution: {
  //   type: String,
  //   required: true,
  //   enum: ['720p', '1080p', '1440p', '4K'],
  // },
  // aspectRatio: {
  //   type: String,
  //   required: true,
  //   enum: ['16:9', '21:9', '4:3'],
  // },
  // size: {
  //   type: String,
  //   required: true,
  // },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

const Screen = mongoose.model('Screen', screenSchema);

module.exports = Screen;
