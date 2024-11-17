const Wishlist = require('../../Models/Wishlist');
const Service = require('../../Models/Service');
const jwt = require('jsonwebtoken');

module.exports = {
    addServiceToWishlist: async (req, res) => {
        try {
            const { serviceIds } = req.body;
            const userId = req.userId;
    
            if (!Array.isArray(serviceIds) || serviceIds.length === 0) {
                return res.status(400).json({ message: 'serviceIds must be a non-empty array.' });
            }
    
            let wishlist = await Wishlist.findOne({ userId });
            if (!wishlist) {
                wishlist = new Wishlist({ userId, services: [] });
            }
    
            const existingServiceIds = wishlist.services.map(s => s.serviceId.toString());
    
            const newServices = serviceIds.filter(serviceId =>
                !existingServiceIds.includes(serviceId)
            );
    
            if (newServices.length === 0) {
                return res.status(400).json({ message: 'All selected services are already in the wishlist.' });
            }
    
            const validServices = [];
            for (let serviceId of newServices) {
                const service = await Service.findById(serviceId).populate('category');
                if (!service) {
                    return res.status(400).json({ message: `Service with ID ${serviceId} does not exist.` });
                }
                validServices.push(service);
            }
    
            const totalServicesCount = wishlist.services.length + validServices.length;
            if (totalServicesCount > 5) {
                return res.status(400).json({ message: 'You can only add up to 5 services in total.' });
            }
    
            validServices.forEach(service => {
                wishlist.services.push({ serviceId: service._id });
            });
    
            await wishlist.save();
    
            return res.status(200).json({ message: 'Services added to wishlist', wishlist });
        } catch (error) {
            console.error('Error adding service to wishlist:', error);
            return res.status(500).json({ message: 'Error adding service to wishlist', error: error.message });
        }
    },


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
