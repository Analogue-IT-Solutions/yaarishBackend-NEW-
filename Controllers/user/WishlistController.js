const Wishlist = require('../../Models/Wishlist');
const Service = require('../../Models/Service');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Datex = require('../../Models/date.Model');

module.exports = {



    addServiceToWishlist: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;
            console.log("Decoded User ID:", userId); 

            const {
                serviceIds,
                categoryIds, 
                timeId,
                addressId,
                date,
                serviceMenCount,
                TotalAmount
            } = req.body;
    
            // Validate 'serviceIds' and 'categoryIds'
            if (!serviceIds || !Array.isArray(serviceIds)) {
                return res.status(400).json({
                    success: false,
                    message: "'serviceIds' is required and must be an array."
                });
            }
    
            if (!categoryIds || !Array.isArray(categoryIds)) {
                return res.status(400).json({
                    success: false,
                    message: "'categoryIds' is required and must be an array."
                });
            }
    
            if (serviceIds.length > 5) {
                return res.status(400).json({
                    success: false,
                    message: "You can add a maximum of 5 services to the wishlist."
                });
            }
    
            if (serviceIds.length !== categoryIds.length) {
                return res.status(400).json({
                    success: false,
                    message: "The number of serviceIds must match the number of categoryIds."
                });
            }
    
            // Validate and parse the date
            const parsedDate = new Date(date);
            if (isNaN(parsedDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid date format. Please use 'YYYY-MM-DD'."
                });
            }
    
            // Fetch the services with populated categories
            const services = await Service.find({ '_id': { $in: serviceIds } }).populate('category');
    
            
            const categorySet = new Set();
            for (let index = 0; index < services.length; index++) {
                const service = services[index];
                if (!service.category) {
                    return res.status(400).json({
                        success: false,
                        message: `Service at index ${index} does not have a valid category.`
                    });
                }
    
                // Compare the category _id with the provided categoryId
                if (service.category._id.toString() !== categoryIds[index].toString()) {
                    categorySet.add(service.category._id.toString());
                }
            }
    
            // Create a new date entry
            const dateEntry = new Datex({
                date: parsedDate
            });
            await dateEntry.save();
    
            // Create a new wishlist entry
            const wishlist = new Wishlist({
                serviceId: serviceIds,
                categoryId: categoryIds,
                addressId,
                date: dateEntry._id,
                serviceMenCount,
                TotalAmount,
                status: 'pending',
                paymentStatus: 'pending',
                timeId,
                userId
            });
    
            await wishlist.save();
    
            
            return res.status(200).json({
                success: true,
                message: "Service(s) added to wishlist successfully",
                data: {
                    wishlist,
                    services
                }
            });
    
        } catch (error) {
            // Catch any error and send response once
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
    ,


    checkoutServiceWishlist: async (req, res) => {
        try {
            const { wishlistId, paymentDetails } = req.body;
    
            if (!wishlistId) {
                return res.status(400).json({
                    success: false,
                    message: "'wishlistId' is required."
                });
            }
    
            if (!paymentDetails || !paymentDetails.paymentMethod || !paymentDetails.amount) {
                return res.status(400).json({
                    success: false,
                    message: "Payment details are required."
                });
            }
    
            const wishlist = await Wishlist.findById(wishlistId)
                .populate('serviceId')
                .populate('categoryId')
                .populate('addressId')
                .populate('serviceProviderId')
                .populate('timeId')
                .populate('date');
    
            if (!wishlist) {
                return res.status(404).json({
                    success: false,
                    message: "Wishlist not found."
                });
            }
    
            const totalAmount = wishlist.TotalAmount;
            const paidAmount = paymentDetails.amount;
    
            if (paidAmount < totalAmount) {
                return res.status(400).json({
                    success: false,
                    message: "Insufficient payment. Please check your payment details."
                });
            }
    
            // Here, you can add payment gateway logic if needed (e.g., integrating with Stripe, PayPal, etc.)
    
            // Update the wishlist status to 'paid' after successful payment
            wishlist.status = 'paid';
            wishlist.paymentStatus = 'completed';
    
            await wishlist.save();
    
            res.status(200).json({
                success: true,
                message: "Checkout completed successfully.",
                data: {
                    wishlist
                }
            });
    
        } catch (error) {
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    },
    


    getWishlist: async (req, res) => {
        try {
            
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;
            console.log("Decoded User ID:", userId); 
            if (!userId) {
                return res.status(400).json({
                    success: false,
                    message: "'userId' is required."
                });
            }
    
            
            const wishlists = await Wishlist.find({ userId })
                .populate('serviceId')  // Populate the service details
                .populate('categoryId') // Populate the category details
                .populate('date');      // Populate the date details
    
            if (wishlists.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "No wishlist found for the user."
                });
            }
    
            // Send the response with the fetched wishlist
            return res.status(200).json({
                success: true,
                message: "Wishlist fetched successfully.",
                data: wishlists
            });
        } catch (error) {
            // Catch any error and send response
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }
    } ,

    makePayment: async (req, res) => {
        try {
            const { userId } = req.body;
            const wishlist = await Wishlist.findOne({ userId }).populate('services.serviceId');

            if (!wishlist || wishlist.services.length === 0) {
                return res.status(404).json({ message: 'No services in wishlist' });
            }

            wishlist.services = [];
            await wishlist.save();

            return res.status(200).json({ message: 'Payment successful', wishlist });
        } catch (error) {
            console.error('Error processing payment:', error);
            return res.status(500).json({ message: 'Error processing payment', error: error.message });
        }
    }
};
