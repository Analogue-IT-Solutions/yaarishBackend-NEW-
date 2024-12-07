const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const movieTheaterSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: Number, required: true, unique: true },
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    password: { type: String, required: false, default: "" },
    confirmPassword: {
        type: String,
        requried: false
    },
    role: {
        type: String,
        required: true,
        default : "movie_theater"
    },

    status: { type: String, required: false, default: 'Active' },
});

const movieTheater = mongoose.model("movieTheater", movieTheaterSchema);
module.exports = movieTheater;