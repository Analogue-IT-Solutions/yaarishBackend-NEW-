const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");


const bankDetailsSchema = new mongoose.Schema({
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
    bank_details: {
        type: Boolean,
        required: true,
        default: false
    },
});

const bankDetails = mongoose.model("bankDetails", bankDetailsSchema);
module.exports = bankDetails;