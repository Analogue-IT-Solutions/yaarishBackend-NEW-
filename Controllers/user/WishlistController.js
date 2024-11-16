const Wishlist = require('../../Models/Wishlist');
const Service = require('../../Models/Service');
const jwt = require('jsonwebtoken');

module.exports = {
    addServiceToWishlist: async (req, res) => {
        try {
            const { serviceIds } = req.body;
            const userId = req.userId; // Assuming userId is set by your authentication middleware
    
            // Check if serviceIds is an array and not empty
            if (!Array.isArray(serviceIds) || serviceIds.length === 0) {
                return res.status(400).json({ message: 'serviceIds must be a non-empty array.' });
            }
    
            // Find or create wishlist for the user
            let wishlist = await Wishlist.findOne({ userId });
    
            if (!wishlist) {
                wishlist = new Wishlist({ userId, services: [] });
            }
    
            // Get the existing serviceIds in the wishlist
            const existingServiceIds = wishlist.services.map(s => s.serviceId.toString());
    
            // Filter out the services that are already in the wishlist
            const newServices = serviceIds.filter(serviceId =>
                !existingServiceIds.includes(serviceId)
            );
    
            // If no new services to add, return a message
            if (newServices.length === 0) {
                return res.status(400).json({ message: 'All selected services are already in the wishlist.' });
            }
    
            // Check if the total number of services in the wishlist exceeds 5
            const totalServicesCount = wishlist.services.length + newServices.length;
            if (totalServicesCount > 5) {
                return res.status(400).json({ message: 'You can only add up to 5 services in total.' });
            }
    
            // Push new services to the wishlist
            newServices.forEach(serviceId => {
                wishlist.services.push({ serviceId });
            });
    
            // Save the updated wishlist
            await wishlist.save();
    
            return res.status(200).json({ message: 'Services added to wishlist', wishlist });
        } catch (error) {
            console.error('Error adding service to wishlist:', error);
            return res.status(500).json({ message: 'Error adding service to wishlist', error: error.message });
        }
    },

    getWishlist : async (req, res) => {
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
