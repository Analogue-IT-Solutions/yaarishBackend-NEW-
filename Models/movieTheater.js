const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { Bank_Details } = require("../Controllers/user/MovieTheaterController");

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

    theaterLogo: {
        type: String,
        required: false

    },

    Location: {
        type: String,
        required: false
    },

    Area: {
        type: String,
        required: false
    },

    Address: {
        type: String,
        required: false
    },

    Screens: {
        type: Number,
        required: false
    },
    
    bankName: {
        type: String,
        required: false
    },

    accountNumber : {
        type: String,
        required: false
    },

    accountType : {
        type: String,
        enum: ["Savings_account", "Current_account", "Business_account"], 
        required: false
    },

    Branch:  {
        type: String,
        required: false
    },

    IFSC_code:{
        type: String,
        required: false
    },
   Movie_Details : { type: Boolean, required: true, default: false },
   Bank_Details : { type: Boolean, required: true, default: false },

    status: { type: String, required: false, default: 'Active' },
});

const movieTheater = mongoose.model("movieTheater", movieTheaterSchema);
module.exports = movieTheater;