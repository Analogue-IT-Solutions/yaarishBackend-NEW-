const mongoose = require('mongoose');

const subscriberSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },

    serviceProvidername: {type: String, required: false},
    serviceProviderphone: {type: String, required: false},
    subscription_Id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subscription',
        required: false,
    },
    order_Id: {type: String , required: false},

    paymentId: {type: String, required: false},

    // suvscription_status: {
    //     type: String, required : false
    // },

    subscription_end: {
        type: Number, required: false, default: "......"},
        
        
        status: { type: String, required: false, default: 'Active' }    
    },
    
    
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true }
    });

const subscribers = mongoose.model("subscribers", subscriberSchema);

module.exports = subscribers;