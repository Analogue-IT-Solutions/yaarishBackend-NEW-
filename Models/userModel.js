const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const Service = require('../Models/Service.js');

const UserSchema = new mongoose.Schema({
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
        type: String, required: true,
        enum: ["admin", "user", "service_provider"],
        default: 'user'
    },
    activeRole: {
        type: String,
        enum: ["user", "service_provider"],
        default: 'user'
    },

    country_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Country', required: false },

    wallet: { type: Number, required: true, default: 0 },
    address: { type: String, required: false },
    photo: { type: String, required: false, default : "C:\Users\Dhaks\Downloads\yaarishhh.png" },
    status: { type: String, required: false, default: 'Active' },
    otp: { type: String },
    otp_status: { type: String, required: false },
    lat: { type: String, required: false },
    long: { type: String, required: false },
    aadhar_no: { type: String, required: false, default: "" },
    passport_no: { type: String, required: false, default: "" },
    pin_1: { type: Number, required: false },
    pin_2: { type: Number, required: false },
    pin_3: { type: Number, required: false },
    pin_3: { type: Number, required: false },
    pin_4: { type: Number, required: false },
    pin_5: { type: Number, required: false },
    categories: [{ type: String }],
    pin_codes: [{ type: String, required: false }],
    drivers_license_no: { type: String, required: false, default: "" },
    subscription_end: { type: Date, required: false },
    suvscription_status: {
        type: String,
        default: false
    },
    services: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service'
    }],
    fcm_tokens: [{ type: String }],

}, {
    timestamps: true
});


//register
// UserSchema.pre("save", async function (next) {
//     if (!this.isModified("password")) {
//         next();
//     }
//     const salt = await bcrypt.genSalt(10);
//     this.password = await bcrypt.hash(this.password, salt);
// });

//LOGIN
// In your User model file
UserSchema.methods.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model("User", UserSchema);
module.exports = User;