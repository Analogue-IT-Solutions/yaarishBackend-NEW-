const mongoose = require('mongoose');

const WishlistSchema = new mongoose.Schema({
  
    services: [{
        serviceId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Service',
            required: true
        }
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true,
    toJSON: { virtuals: true }
});

const Wishlist = mongoose.model('Wishlist', WishlistSchema);
module.exports = Wishlist;
