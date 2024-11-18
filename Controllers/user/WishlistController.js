const Wishlist = require('../../Models/Wishlist');
const Service = require('../../Models/Service');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Datex = require('../../Models/date.Model');

module.exports = {



    addServiceToWishlist: async (req, res) => {
        try {
            const {
                serviceIds,
                categoryIds, // Correct key name
                timeId,
                addressId,
                serviceProviderId,
                date,
                time,
                serviceMenCount,
                TotalAmount,
                serviceProviderPhone,
                icon,
            } = req.body;

            // Validate serviceIds
            if (!serviceIds || !Array.isArray(serviceIds)) {
                return res.status(400).json({
                    success: false,
                    message: "'serviceIds' is required and must be an array."
                });
            }

            // Validate categoryIds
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

            const services = await Service.find({ '_id': { $in: serviceIds } }).populate('category');

            const categorySet = new Set();
            services.forEach((service, index) => {
                if (service.category._id.toString() !== categoryIds[index].toString()) {
                    categorySet.add(service.category._id.toString());
                }
            });

            // if (categorySet.size !== serviceIds.length) {
            //     return res.status(400).json({
            //         success: false,
            //         message: "Each service must belong to the specified category."
            //     });
            // }

            // add a date to the date collection
            const dateEntry = new Datex({
                date
            });
            await dateEntry.save();

            const wishlist = new Wishlist({
                serviceId: serviceIds,
                categoryId: categoryIds,
                addressId,
                serviceProviderId,
                date: dateEntry._id,
                // time,
                serviceMenCount,
                TotalAmount,
                serviceProviderPhone,
                icon,
                status: 'pending',
                paymentStatus: 'pending',
                timeId
            });

            await wishlist.save();

            res.status(200).json({
                success: true,
                message: "Service(s) added to wishlist successfully",
                data: {
                    wishlist,
                    services
                }
            });
        } catch (error) {
            res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }
    
    
    ,


    // checkoutWishlist: async (req, res) => {
    //     try {
    //         const { wishlistId } = req.params;
    //         const userId = req.userId; 

    //         if (!userId) {
    //             return res.status(400).json({ message: 'Invalid or missing user ID.' });
    //         }


    //         const wishlist = await Wishlist.findOne({ _id: wishlistId, userId })
    //             .populate('services.serviceId');

    //         if (!wishlist) {
    //             return res.status(400).json({ message: 'Wishlist does not exist for this user.' });
    //         }

    //         if (wishlist.services.length === 0) {
    //             return res.status(400).json({ message: 'Wishlist is empty.' });
    //         }

    //         const serviceIds = wishlist.services.map(s => s.serviceId._id);

    //         const services = await Service.find({ _id: { $in: serviceIds } }).populate('category');
    //         if (services.length === 0) {
    //             return res.status(400).json({ message: 'No valid services in the wishlist.' });
    //         }

    //         if (services.length > 5) {
    //             return res.status(400).json({ message: 'You can only book up to 5 services at once.' });
    //         }

    //         const bookingData = {
    //             userId,
    //             serviceId: services.map(s => s._id),
    //             categoryId: services[0]?.category._id || null,
    //             status: 'pending',
    //             paymentStatus: 'pending',
    //             TotalAmount: services.reduce((total, service) => total + service.price, 0)
    //         };

    //         const newBooking = new Booking(bookingData);
    //         await newBooking.save();

    //         wishlist.services = [];
    //         await wishlist.save();

    //         return res.status(200).json({
    //             message: 'Booking created successfully',
    //             booking: newBooking
    //         });
    //     } catch (error) {
    //         console.error('Error during wishlist checkout:', error);
    //         return res.status(500).json({
    //             message: 'Error during wishlist checkout',
    //             error: error.message
    //         });
    //     }
    // },


    getWishlist: async (req, res) => {
        try {

            const userId = req.userId;

            // if (!userId) {
            //     return res.status(401).json({ message: 'User not authenticated' });
            // }


            const wishlist = await Wishlist.findOne({ userId }).populate('services.serviceId');

            console.log('Retrieved wishlist:', wishlist);


            if (!wishlist) {
                return res.status(404).json({ message: 'Wishlist not found' });
            }


            return res.status(200).json(wishlist);
        } catch (error) {
            console.error('Error retrieving wishlist:', error);
            return res.status(500).json({ message: 'Error retrieving wishlist', error: error.message });
        }
    },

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
