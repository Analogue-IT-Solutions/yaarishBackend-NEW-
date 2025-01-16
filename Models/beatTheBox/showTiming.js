const mongoose = require("mongoose");

const ShowSchema = new mongoose.Schema({
    showTime: {
      type: String,
      required: true,
      trim: true,
    },
    screenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Screen", 
      required: true,
    },
    screenNumber: {type: String, required: false},
},{
    timestamps: true
});

const Show = mongoose.model('Show', ShowSchema);

module.exports = Show;