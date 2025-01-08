const mongoose = require('mongoose');
const CronJob = require('node-cron');
const Notification = require('../Models/NotificationModel');
const User = require('../Models/userModel');
const Subscribers = require('../Models/subscriber');



exports.initScheduledJobs = () => {
    const scheduledJobFunction = CronJob.schedule("0 0 1 * *", () => {
        deleteNotification();
    });
    scheduledJobFunction.start();
};
    
async function deleteNotification() {
    try {
        const now = new Date();
        await Notification.deleteMany({ createdAt: { $lt: now } });
        console.log('Old notifications deleted successfully');
    } catch (error) {
        console.error('Error deleting notifications:', error);
    }
}

exports. initScheduledOtp = () => {
    const scheduledJobFunction = CronJob.schedule("*/10 * * * *", () => {
        deleteUserIfNotVerified();
    });
    
    scheduledJobFunction.start(); 
};

async function deleteUserIfNotVerified() {
    try {
        const now = new Date();
        const usersToDelete = await User.find({
            otp_expiry: { $lt: now },
            otp_status: { $ne: 'verified' }
        });
        if (usersToDelete.length > 0) {
            await User.deleteMany({
                otp_expiry: { $lt: now },
                otp_status: { $ne: 'verified' }
            });

            console.log('Users without verification are deleted successfully.');
        } else {
            // console.log('No unverified users to delete.');
        }
    } catch (error) {
        console.error('Error deleting users:', error);
    }
}

exports.initScheduledSubscriptionUsers = () => {
    const scheduledJobFunction = CronJob.schedule("*/10 * * * *", () => {
        inactiveIfExpired();

    });

   
}

async function inactiveIfExpired() {
    try {
        const now = new Date();
        const updateResult = await Subscribers.updateMany(
            { status: 'Active', subscription_end: { $lt: now } },
            { $set: { status: 'Inactive' } }
        );
        console.log(`${updateResult.modifiedCount} subscriptions marked as inactive.`);
        const deleteResult = await Subscribers.deleteMany({ status: 'Inactive' });
        console.log(`${deleteResult.deletedCount} inactive subscriptions deleted.`);
    } catch (error) {
        console.error('Error updating or deleting subscription statuses:', error);
    }
}


