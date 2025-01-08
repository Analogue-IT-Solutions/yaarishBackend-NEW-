const mongoose = require('mongoose');
const cron = require('node-cron');
const Notification = require('../Models/NotificationModel');



const deleteOldNotifications = async () => {
    try {
        const cutoffTime = new Date(Date.now() - 5000);
        const notifications = await Notification.find({ date: { $lt: cutoffTime } });

        if (notifications.length === 0) {
            console.log('No notifications older than 5 seconds.');
            return;
        }

        for (let i = 0; i < notifications.length; i++) {
            const notification = notifications[i];
            await Notification.findByIdAndDelete(notification._id);
        }

        console.log(`Deleted ${notifications.length} notifications older than 5 seconds.`);
    } catch (error) {
        console.error('Error deleting old notifications:', error);
    }
};
    
    // // Call the function every 5 seconds
    // setInterval(deleteOldNotifications, 5000);

// cron.schedule('*/5 * * * * *', () => {
//     console.log('Running scheduled task...');
//     deleteOldNotifications();
// });
