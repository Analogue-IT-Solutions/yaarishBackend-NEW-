const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");


const movieTheaterSchema = new mongoose.Schema({
    Movie_theater_name: { type: String, required: false },
    email_id: { type: String, required: false },
    phone_number: { type: Number, required: false, unique: true },
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    fcm_token: { type: [String], default: [] },
    password: { type: String, required: false, default: "" },
    confirmPassword: { type: String, required: false },
    Executive: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'executive',
        required: false
    },
    role: {
        type: String,
        required: false,
        default: "movie_theater"
    },
    movie_details: { type:Boolean, required: false, default: false },
    bank_details: { type:Boolean, required: false , default: false},    
    status: { type: String, required: false, default: 'Active' }, 
});

const movieTheater = mongoose.model("movieTheater", movieTheaterSchema);
module.exports = movieTheater;