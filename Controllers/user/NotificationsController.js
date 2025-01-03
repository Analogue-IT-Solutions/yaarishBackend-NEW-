const Notification = require('../../Models/NotificationModel');
const jwt = require("jsonwebtoken");

module.exports = {
    getNotifications: async (req, res) => {
        try {
            const token = req.headers.authorization.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			const userId = decoded.id;
            if (!userId) {
				return res.status(400).json({ status: 'fail', message: 'User ID is missing in the request parameters!' });
			}
            const allNotifications = await Notification.find().sort({ createdAt: -1 }); 
            return res.status(200).json({
                success: true,
                message: 'Notifications retrieved successfully.',
                data: allNotifications
            });
        } catch (error) {
            console.error('Error retrieving Notification:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error.',
                error: error.message
            });
        }
    },

}