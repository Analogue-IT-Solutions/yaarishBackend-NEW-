const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
  {
    MovieName: { type: String, required: true },
    type: { type: String, required: true },
    duration: { type: Number, required: true },
    censorship: {
      type: String,
      enum: ["13+", "16+", "18+"],
      required: true,
    },
    cast: [
      {
        originalName: { type: String, required: false },
        nameInMovie: { type: String, required: false },
        castPhoto: { type: String, required: false },
      }
    ],

    crew: [
      {
        originalName: { type: String, required: false },
        designation: { type: String, required: false },
        crewPhone: {type: String, required : false}
        

      }
    ],

    TicketPrice: { type: Number, required: true },
    language: { type: String, required: true },
    showTimings: [
      {
        screenId: { type: mongoose.Schema.Types.ObjectId, ref: "Screen", required: true },
        date: { type: Date, required: false, default: "" },
        time: { type: String, required: false, default: "" },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Movie", movieSchema);
