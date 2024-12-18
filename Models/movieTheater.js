const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { Bank_Details } = require("../Controllers/user/MovieTheaterController");

const movieTheaterSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: Number, required: true, unique: true },
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    fcm_token: { type: [String], default: [] },
    password: { type: String, required: false, default: "" },
    confirmPassword: { type: String, required: false },
    Executive: {
        type: mongoose.Schema.Types.ObjectId,
               ref: 'executive',
               required: true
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