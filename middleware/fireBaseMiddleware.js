const admin = require('firebase-admin');
const Notification = require('../Models/NotificationModel');
const User = require('../Models/userModel');

module.exports = {
    pushNotification : async (req, res) => {
        try {
            const { Title, Text } = req.body;
    
            if (!Title || !Text) {
                return res.status(400).json({ message: 'Title, Text is required' });
            }
    
            const notificationData = new Notification({
                Title,
                Text,
            });
            const users = await User.find()
            let fcm_token = "";  
            for (let i = 0; i < users.length; i++) {
                const user = users[i];
                if (user.fcm_token) {
                    fcm_token = user.fcm_token;
                    console.log('Found fcmToken:', fcm_token); 
                    break;
                } else {
                    console.log('No fcmToken for user:', user.email);  
                }
            }
    
            if (!fcm_token) {
                return res.status(400).json({ message: 'No FCM token found' });
            }
    
            await notificationData.save(); 
    
            
            const message = {
                notification: {
                    title: Title,
                    body: Text,
                },
                token: fcm_token,  
            };
    
           
            admin.messaging().send(message)
                .then((response) => {
                    console.log('Response:', response);
                    res.status(200).json({ message: 'Notification sent successfully' });
                })
                .catch((error) => {
                    console.error('Error details:', error);
                    res.status(500).json({ message: 'Error sending notification', error: error.message });
                });
    
        } catch (error) {
            console.error('Server error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
}

};