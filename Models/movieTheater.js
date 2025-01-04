const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");


const movieTheaterSchema = new mongoose.Schema({
    movieTheaterOwnerName: { type: String, required: false },
    movieTheaterName: { type: String, required: false },
    email: { type: String, required: true },
    phoneNumber: { type: Number, required: false, unique: true },
    fcm_token: { type: [String], default: [] },
    password: { type: String, required: true, default: "" },
    //executive details
    executive: { type: mongoose.Schema.Types.ObjectId, ref: 'executive', required: true },
    executiveName: { type: String, required: true },
    executiveEmail: { type: String, required: true },
    executiveNumber: { type: String, required: true },
    //movie details
    movieDetails: { type: Boolean, required: false, default: false },
    location: { type: String, required: false },
    Area: { type: String, required: false },
    Address: { type: String, required: false },
    theaterLogo: { type: String, required: false },
    //bank details 
    bank_details: { type: Boolean, required: false, default: false },
    status: { type: String, required: false, default: 'Active' },
}, {
    timestamps: true
});

//register
movieTheaterSchema.pre("save", async function (next) {
    if (!this.isModified("password")) {
        next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
});

//LOGIN
movieTheaterSchema.methods.matchPassword = async function (enterPassword) {
    return await bcrypt.compare(enterPassword, this.password);
};


const movieTheater = mongoose.model("movieTheater", movieTheaterSchema);
module.exports = movieTheater;