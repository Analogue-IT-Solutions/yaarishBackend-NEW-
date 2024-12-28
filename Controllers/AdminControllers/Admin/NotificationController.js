const Notification = require("../../../Models/NotificationModel.js");
const {sendWelcomeNotification} = require("../../../middleware/fireBaseMiddleware.js");
const User = require("../../../Models/userModel.js");
const AWS = require('aws-sdk');
const admin = require("firebase-admin");
const { uploadFile, deleteFile } = require('../../../middleware/awsMiddleware.js');

AWS.config.update({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION
});
const s3 = new AWS.S3();

module.exports = {

    allNotifications: async (req, res) => {
        try {
            const allNotifications = await Notification.find().sort({ createdAt: -1 });
            return res.render('allNotifications', {
                allNotifications: allNotifications,
                success: req.flash('success'),
                error: req.flash('error')
            })
        } catch (error) {
            req.flash('error', 'Internal server error');
            return res.redirect('/admin/dashboard')
        }
    },

    addNotification: async (req, res) => {
        try {
            const { title, message, image, role } = req.body; // Accept role from request
    
            if (!title || !message || !role) {
                return res.status(400).json({ message: 'Title, Message, and Role are required' });
            }
    
            let imageUrl = null;
    
            // Upload image to S3 if provided
            if (image) {
                const uploadedImageUrl = await uploadFile(image, 'test-bucket-jonnas', 'notifications');
                if (!uploadedImageUrl) {
                    return res.status(500).json({ message: 'Error uploading image to S3' });
                }
                imageUrl = uploadedImageUrl;
            }
    
            // Fetch users with the specified role and FCM tokens
            const users = await User.find({ role, fcm_token: { $ne: [] } });
    
            for (const user of users) {
                for (const fcmToken of user.fcm_token) {
                    if (!fcmToken) continue;
    
                    const additionalData = { type: role };
    
                    await sendWelcomeNotification(
                        fcmToken,
                        title,
                        message,
                        imageUrl,
                        additionalData
                    );
                }
            }
    
            // Save notification in the Notification collection
            const newNotification = new Notification({
                title,
                message,
                image: imageUrl,
                role,
                additionalData: { type: role }
            });
    
            await newNotification.save();
    
            req.flash('success', `Notification sent to ${role}s`);
            res.redirect('/admin/notifications');
        } catch (error) {
            console.error('Error adding notification:', error);
            req.flash('error', 'Internal server error');
            res.redirect('/admin/notifications');
        }
    }
    

};
