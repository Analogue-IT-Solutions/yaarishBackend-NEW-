const mongoose = require('mongoose')
const { Schema, model } = require('mongoose');

const WithdrawSchema = new Schema({
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    amount: {
        type: String,
        required: true
    },
    utr: {
        type: String,
        required: true
    },
    desc: {
        type: String,
        required: true
    },
}, {timestamps: true}, 
{ toJSON: { virtuals: true }});


const Withdraw = model('Withdraw', WithdrawSchema)
module.exports = Withdraw