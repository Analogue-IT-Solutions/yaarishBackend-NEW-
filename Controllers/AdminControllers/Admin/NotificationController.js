const Notification = require("../../../Models/NotificationModel.js");
const User = require("../../../Models/userModel.js");
const AWS = require('aws-sdk');
const admin = require("firebase-admin");
const { uploadFile, deleteFile } = require('../../../middleware/awsMiddleware.js');
admin.initializeApp({
    credential: admin.credential.cert(require('../../../utilis/firebase.json')),
});

AWS.config.update({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION
});
const s3 = new AWS.S3();

module.exports = {
    
	allNotifications : async (req, res) => {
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

    addNotification : async (req, res) => {
        try {
            const { title, message, image } = req.body;
    
            if (!title || !message) {
                return res.status(400).json({ message: 'Title and Message are required' });
            }
    
            let imageUrl = null;
    
            if (image) {
                const uploadedImageUrl = await uploadFile(image, 'test-bucket-jonnas', 'notifications');
                if (!uploadedImageUrl) {
                    return res.status(500).json({ message: 'Error uploading image to S3' });
                }
                imageUrl = uploadedImageUrl; 
            }
    
            const notificationData = new Notification({
                title,
                message,
                image: imageUrl || null, 
            });
    
          
            const users = await User.find();
    
            let fcm_tokens = [];
            users.forEach((user) => {
                if (user.fcm_tokens && Array.isArray(user.fcm_tokens)) {
                    fcm_tokens = [...fcm_tokens, ...user.fcm_tokens];
                    console.log('Found fcmTokens for user:', user.email);
                } else {
                    console.log('No fcmToken for user:', user.email);
                }
            });
    
            if (fcm_tokens.length === 0) {
                return res.status(400).json({ message: 'No FCM tokens found for users' });
            }
    
            
            await notificationData.save();
    
            
            const fcmMessage = {
                notification: {
                    title,
                    body: message,
                },
                tokens: fcm_tokens, 
            };
    
           
            admin.messaging().sendMulticast(fcmMessage)
                .then((response) => {
                    console.log('Successfully sent messages:', response);
                    req.flash('success', 'Notification added and sent successfully');
                    res.redirect('/admin/notifications');
                })
                .catch((error) => {
                    console.error('Error sending message:', error);
                    req.flash('error', 'Error sending notification');
                    res.redirect('/admin/notifications');
                });
    
        } catch (error) {
            console.error('Error adding notification:', error);
            req.flash('error', 'Internal server error');
            res.redirect('/admin/notifications');
        }
    }








};