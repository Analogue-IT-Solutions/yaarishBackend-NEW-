// const Notification = require("../../Models/Notification.js");
// const Setting = require("../../Models/Setting.js");
// const User = require("../../Models/userModel.js");
// const admin = require("firebase-admin");
// // const serviceAccount = require('../../fcm2.json');
// const { initializeFirebase, createFCMPayload } = require('../../utlis/fcmService.js');


// module.exports = {
    
// 	index : async (req, res) => {
// 		const setting = await Setting.findOne().skip(0);
// 		const notifications = await Notification.find();
// 		res.render('admin/notifications',{setting,notifications});
// 	},

//     store: async (req, res) => {
//         !admin.apps.length ?
//                 	    admin.initializeApp({
//                           credential: admin.credential.cert(serviceAccount),
//                           databaseURL: "https://jnfdjvnojnf.firebaseio.com"
//                         }) : admin.app();
//         const message = {
//             notification: {
//                 title: req.body.title,
//                 body: req.body.message,
//                 // imageUrl: "https://i.ytimg.com/vi/iosNuIdQoy8/maxresdefault.jpg" // Common image for all platforms
//             },
//             android: {
//                 priority: "high",
//                 notification: {
//                     clickAction: "OPEN_ACTIVITY",
//                     icon: "your_icon"
//                 }
//             }
    
//         };
//         const users = await User.find({ "fcm_token": { $exists: true } }).select(['fcm_token']);
//         for (const user of users) {
//             if (user.fcm_token) {
//                 try {
//                     // Send notification to specific user token
//                     const response = await admin.messaging().send({
//                         ...message,
//                         token: user.fcm_token
//                     });
//                     //console.log('Successfully sent message:', response);
//                 } catch (error) {
//                     console.error('Error sending message:', error);
//                 }
//             }
    
//             const notification = new Notification();
//             notification.sender = req.session.user._id;
//             notification.reciever = user._id;
//             notification.title = req.body.title;
//             notification.message = req.body.message;
//             await notification.save();
//         }
    
//         req.session.sessionFlash = {
//             type: 'success',
//             message: 'Notification sent!'
//         };
//         res.redirect('back');
//     },



// 	delete : async (req, res) => {
// 		const notification = await Notification.findByIdAndDelete(req.body.id);
// 		res.send('Notification Deleted');
// 	},
// }