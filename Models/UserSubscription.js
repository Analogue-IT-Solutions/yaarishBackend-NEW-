const mongoose = require('mongoose')
const { Schema, model } = require('mongoose')

const UserSubscriptionSchema = new Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
    },
    subscription: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Subscription",
    },
    from: {
        type: Date,
        required: true
    },
    to: {
        type: Date,
        required: true
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'cancelled', 'expired'],
        default: 'inactive',
    },
    
},{timestamps: true},
 { toJSON: { virtuals: true }});


const UserSubscription = model('UserSubscription', UserSubscriptionSchema)
module.exports = UserSubscription