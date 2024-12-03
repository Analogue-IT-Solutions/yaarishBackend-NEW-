const Wishlist = require('../../Models/Wishlist');
const mongoose = require('mongoose');
const SelectedCategory = require('../../Models/selectedCategory');
const jwt = require("jsonwebtoken");
const BookingDate = require('../../Models/date.Model');
const Time = require('../../Models/timeModel');
const Service = require('../../Models/Service');
const Category = require('../../Models/categoriesModel');
const User = require('../../Models/userModel');
const Address = require('../../Models/address');
const Settings = require('../../Models/settings')
const crypto = require('crypto');
const axios = require('axios');
const payuConfig = require('../../Config/payUConfig');

module.exports = {



    addServiceToWishlist: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;
    
            const {
                serviceId,
                categoryId,
                timeId,
                status,
                addressId,
                date,
                serviceMenCount,
                TotalAmount
            } = req.body;
    
            if (!userId) {
                return res.status(401).json({ message: 'Unauthorized: userId not found in token.' });
            }
    
            if (!serviceId) {
                return res.status(400).json({ message: 'serviceId is required.' });
            }
    
            const validStatuses = ['pending', 'accepted', 'declined'];
            if (status && !validStatuses.includes(status)) {
                return res.status(400).json({ message: 'Invalid status value.' });
            }
    
            if (!mongoose.Types.ObjectId.isValid(serviceId)) {
                return res.status(400).json({ message: `Invalid service ID: ${serviceId}` });
            }
    
            const service = await Service.findById(serviceId);
            if (!service) {
                return res.status(404).json({ message: `Service not found for ID: ${serviceId}` });
            }
    
            const wishlistCategory = await Category.findById(categoryId);
            if (!wishlistCategory) {
                return res.status(404).json({ message: 'Category not found' });
            }
    
            const address = await Address.findById(addressId);
            if (!address) {
                return res.status(404).json({ message: 'Address not found' });
            }
    
            if (!date) {
                return res.status(400).json({ message: 'Date is required.' });
            }
    
            const settings = await Settings.findOne();
            if (!settings || settings.initialAmount === undefined) {
                return res.status(400).json({ message: 'Initial amount not found in settings.' });
            }
    
            // Calculate the TotalAmount using initialAmount and serviceMenCount only if TotalAmount is not provided
            const calculatedTotalAmount = settings.initialAmount * serviceMenCount;
            const finalTotalAmount = TotalAmount || calculatedTotalAmount; // Use TotalAmount if provided, otherwise use calculatedTotalAmount
    
            const user = await User.findById(userId);
            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }
    
            const wishlistCount = await Wishlist.countDocuments({ userId: userId });
            if (wishlistCount >= 5) {
                return res.status(400).json({ message: 'You can only add up to 5 services to the wishlist.' });
            }
    
            if (user.wishlistAddCount < 5) {
                user.wishlistAddCount += 1;
                await user.save();
            }
    
            let wishlistDate = await BookingDate.findOne({ date: date });
            if (!wishlistDate) {
                const newDate = new BookingDate({ date: date });
                wishlistDate = await newDate.save();
            }
    
            const wishlist = await Wishlist.create({
                userId: new mongoose.Types.ObjectId(userId),
                serviceId: new mongoose.Types.ObjectId(serviceId),
                categoryId: new mongoose.Types.ObjectId(categoryId),
                timeId: new mongoose.Types.ObjectId(timeId),
                addressId: new mongoose.Types.ObjectId(addressId),
                status: status || 'pending',
                paymentStatus: 'pending',
                serviceMenCount,
                date: wishlistDate._id,
                TotalAmount: finalTotalAmount  // Use the calculated or provided total amount here
            });
    
            const populatedWishlist = await Wishlist.findById(wishlist._id)
                .populate({ path: 'serviceId', select: 'name icon' })
                .populate({ path: 'categoryId', select: 'name' })
                .populate({ path: 'timeId', select: 'time' })
                .populate({ path: 'addressId', select: 'street city state zip' })
                .populate({ path: 'date', select: 'date' });
    
            let formattedDate = null;
            if (populatedWishlist.date) {
                formattedDate = populatedWishlist.date.date.toISOString().split('T')[0];
            }
    
            await wishlist.save();
            return res.status(201).json({
                message: 'Sub-Service added to wishlist successfully',
                wishlist: [
                    {
                        userId: userId,
                        details: {
                            ...populatedWishlist.toObject(),
                            date: formattedDate,
                            serviceMenCount,
                            TotalAmount: finalTotalAmount  // Keep the same response as before
                        }
                    }
                ]
            });
    
        } catch (error) {
            console.error('Error creating wishlist:', error);
    
            if (error instanceof mongoose.Error.ValidationError) {
                return res.status(400).json({ message: 'Validation error', error });
            }
    
            return res.status(500).json({ message: 'Error creating wishlist', error });
        }
    }
    ,


    checkoutWishlist: async (req, res) => {
        try {
            const { wishlistIds } = req.body;


            // if (!wishlistIds || !Array.isArray(wishlistIds) || wishlistIds.length === 0) {
            //     return res.status(400).json({
            //         success: false,
            //         message: "'wishlistIds' must be a non-empty array."
            //     });
            // }

            let processedWishlists = [];


            for (let wishlistId of wishlistIds) {
                const wishlist = await Wishlist.findById(wishlistId)
                // .populate('serviceId')
                // .populate('categoryId')
                // .populate('addressId')
                // .populate('serviceProviderId')
                // .populate('timeId')
                // .populate('date');

                if (!wishlist) {

                    processedWishlists.push({
                        wishlistId,
                        success: false,
                        message: "Wishlist not found."
                    });
                    continue;
                }



                await wishlist.save();


                processedWishlists.push({
                    wishlistId,
                    success: true,
                    message: "Checkout completed successfully."
                });
            }


            const successfulWishlistIds = processedWishlists
                .filter(item => item.success)
                .map(item => item.wishlistId);

            return res.status(200).json({
                success: true,
                message: "Checkout process completed for the provided wishlists.",
                data: successfulWishlistIds
            });

        } catch (error) {
            return res.status(500).json({
                success: false,
                message: error.message
            });
        }
    },
    initiatePayment: async (req, res) => {
        try {
            const baseUrl = `${req.protocol}://${req.get('host')}`;
            const { wishlistIds } = req.body;
    
            if (!Array.isArray(wishlistIds) || wishlistIds.length === 0) {
                return res.status(400).json({ success: false, message: 'Wishlist IDs must be an array and cannot be empty' });
            }
            const payuConfig = {
				merchantKey: '8606337',
				salt: 'BuoA4HAo4GIZ5AvMYRPVyFX80sDSrWxg',
				authUrl: 'https://test.payu.in/_payment', // Use sandbox URL for testing
			};
    
            const txnId = `Txn${new Date().getTime()}`;  // Generate txnId once
            const wishlistData = [];
            let orderId = null;
    
            // Iterate over each wishlistId and generate payment details
            for (const wishlistId of wishlistIds) {
                const wishlist = await Wishlist.findById(wishlistId)
                    .populate('serviceId', 'name')
                    .populate('userId', 'email phone name');
    
                if (!wishlist) {
                    wishlistData.push({ wishlistId, message: 'Wishlist not found' });
                    continue;
                }
    
                // Safeguard against missing values
                const totalAmount = wishlist.TotalAmount || '0';
                const serviceName = wishlist.serviceId?.map(service => service.name).join(', ') || 'Unknown Service';
                const userId = wishlist.userId?._id?.toString() || 'N/A';
                const userEmail = wishlist.userId?.email || 'Unknown Email';
                const userPhone = wishlist.userId?.phone ? String(wishlist.userId.phone) : 'Unknown Phone'; // Ensure phone is a string
                const userName = wishlist.userId?.name || 'Unknown Name';
    
                // Generate unique orderId for the payment (only once for the first wishlistId)
                if (!orderId) {
                    orderId = `Order${new Date().getTime()}`;
                }
    
                // Construct hashString for PayU
                const hashString = `${payuConfig.merchantKey}|${wishlistId}|${totalAmount}|Booking for ${serviceName}|${userId}|${userEmail}|||||||||||${payuConfig.salt}`;
                const hash = crypto.createHash('sha512').update(hashString).digest('hex');
    
                const payUData = {
                    Key: payuConfig.merchantKey,
                    txnid: txnId,  
                    amount: totalAmount,
                    productinfo: `Booking for ${serviceName}`,
                    firstname: userName,
                    email: userEmail,
                    phone: userPhone, 
                    surl: `${baseUrl}/payment/success`,
                    furl: `${baseUrl}/payment/failure`,
                    hash: hash,
                    service_provider: "payu_paisa" 
                };
    
                wishlistData.push({
                    wishlistId,
                    message: 'Payment initiation data generated.',
                    paymentGatewayData: payUData
                });
            }
            
    
            return res.status(200).json({
                success: true,
                message: 'Order created and payment initiated',
                orderId: orderId,  // Same orderId for all wishlists
                paymentGatewayData: wishlistData.map(data => data.paymentGatewayData)  // Include payment details for each wishlistId
            });
        } catch (error) {
            console.error('Error initiating payment:', error);
            return res.status(500).json({ success: false, message: 'Error initiating payment', error });
        }
    },

    handlePaymentSuccess: async (req, res) => {
        try {
            const { status, txnid, amount, hash } = req.body;

            // Find the booking using transaction ID
            const wishlist = await Wishlist.findById(txnid);
            if (!wishlist) {
                return res.status(404).json({ message: 'Wishlist not found' });
            }


            // Validate the hash
            const hashString = `${payuConfig.merchantKey}|${txnid}|${amount}|Booking for ${wishlist.serviceId?.map(service => service.name).join(', ')}|${wishlist.userId}|||||||||||${payuConfig.salt}`;
            const generatedHash = crypto.createHash('sha512').update(hashString).digest('hex');

            if (generatedHash !== hash) {
                return res.status(400).json({ message: 'Hash mismatch' });
            }

            // Update booking status
            if (status === 'success') {
                wishlist.paymentStatus = 'accepted';
                wishlist.status = 'accepted';
                await wishlist.save();

                return res.status(200).json({
                    message: 'Payment successful',
                    booking: wishlist,
                });
            } else {
                return res.status(400).json({ message: 'Invalid payment status' });
            }
        } catch (error) {
            console.error('Error in handlePaymentSuccess:', error);
            return res.status(500).json({ message: 'Internal server error', error });
        }
    },

    handlePaymentFailure: async (req, res) => {
        try {
            const { status, txnid, amount, hash } = req.body;

            // Find the booking using transaction ID
            const wishlist = await Wishlist.findById(txnid);
            if (!wishlist) {
                return res.status(404).json({ message: 'Wishlist not found' });
            }


            // Validate the hash
            const hashString = `${payuConfig.merchantKey}|${txnid}|${amount}|Booking for ${wishlist.serviceId?.map(service => service.name).join(', ')}|${wishlist.userId}|||||||||||${payuConfig.salt}`;
            const generatedHash = crypto.createHash('sha512').update(hashString).digest('hex');

            if (generatedHash !== hash) {
                return res.status(400).json({ message: 'Hash mismatch' });
            }

            // Update booking status
            if (status === 'failure') {
                wishlist.paymentStatus = 'failed';
                wishlist.status = 'declined';
                await wishlist.save();

                return res.status(200).json({
                    message: 'Payment failed',
                    booking: wishlist,
                });
            } else {
                return res.status(400).json({ message: 'Invalid payment status' });
            }
        } catch (error) {
            console.error('Error in handlePaymentFailure:', error);
            return res.status(500).json({ message: 'Internal server error', error });
        }
    },





    getWishlist: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            const userId = decoded.id;

            if (!userId) {
                return res.status(400).json({
                    success: false,
                    message: "'userId' is required."
                });
            }


            const wishlists = await Wishlist.find({ userId })
                .populate('serviceId')
                .populate('categoryId')
                .populate({ path: 'timeId', select: 'time' })
                .populate({ path: 'date', select: 'date' });

            if (wishlists.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: "No wishlist found for the user."
                });
            }


            const formattedWishlists = wishlists.map(wishlist => {
                if (wishlist.date && wishlist.date.date) {
                    const formattedDate = wishlist.date.date.toISOString().split('T')[0].replace(/-/g, ':');
                    wishlist.date.date = formattedDate;
                }
                return wishlist;
            });

            return res.status(200).json({
                success: true,
                message: "Wishlist fetched successfully.",
                data: formattedWishlists
            });
        } catch (error) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }
    }

};


