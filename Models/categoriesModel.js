const mongoose = require('mongoose');

const CategoriesSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true
        },
        icon: {
            type: String,
            required: true
        },
        status: {
            type: String,
            default: 'Active',
            required: true
        }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true } 
    }
);


// CategoriesSchema.virtual("icon_path").get(function () {
//     // return `https://ezewin.s3.ap-south-1.amazonaws.com/${this.icon}`;
//     return `https://test-bucket-jonnas.s3.ap-south-1.amazonaws.com/${this.icon}`;
// });


const Category = mongoose.model('Category', CategoriesSchema);
module.exports = Category;
