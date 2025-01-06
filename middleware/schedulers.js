const mongoose = require('mongoose');
const cron = require('node-cron');
const Notification = require('../Models/NotificationModel');

const deleteOldNotifications = async () => {
    try {
        const cutoffDate = new Date();
        cutoffDate.setSeconds(cutoffDate.getSeconds() - 5);

        const result = await Notification.deleteMany({
            createdAt: { $lt: cutoffDate }, 
            role: { $in: ["user", "service_provider"] } 
        });

        console.log(`Deleted ${result.deletedCount} notifications older than 5 seconds.`);
    } catch (error) {
        console.error('Error deleting old notifications:', error);
    }
};

cron.schedule('*/5 * * * * *', () => {
    console.log('Running scheduled task to delete old notifications...');
    deleteOldNotifications();
});


console.log("Cron job scheduled");
