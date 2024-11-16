const mongoose = require('mongoose')
const { Schema, model } = require('mongoose')

const NewsletterSchema = new Schema({

    email: {
        type: String,
        required: true
    },
    
}, {
    timestamps: true
})

const Newsletter = model('Newsletter', NewsletterSchema)
module.exports = Newsletter