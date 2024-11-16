const { mongoose, Schema, model } = require('mongoose')

const SubscriptionSchema = new Schema({
    name: {
        type: String,
        required: true
    },
    days: {
        type: Number,
        required: true
    },
    price: {
        type: String,
        required: true
    },
    discount: {
        type: String,
        required: true
    },
    status: {
        type: String,
        default:'Active',
        required: true
    }
    
},{timestamps: true},
 { toJSON: { virtuals: true }});

const Subscription = model('Subscription', SubscriptionSchema);
module.exports = Subscription