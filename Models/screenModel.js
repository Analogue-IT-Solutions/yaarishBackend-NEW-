const mongoose = require("mongoose");

const screenSchema = new mongoose.Schema({
    screenName: {
        type: String,
        required: true,
      },
      screenNumber: {
        type: Number,
        required: true,
        // unique: true, 
      },
    //   resolution: {
    //     type: String,
    //     required: true,
    //     enum: ['720p', '1080p', '1440p', '4K'], 
    //   },
    //   aspectRatio: {
    //     type: String,
    //     required: true,
    //     enum: ['16:9', '21:9', '4:3'], 
    //   },
    //   size: {
    //     type: String, 
    //     required: true,
    //   },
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

    const screen = mongoose.model('screen', screenSchema);

module.exports = Screen;