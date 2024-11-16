const admin = require("firebase-admin");
// var serviceAccount = require('../fcm2.json');

function initializeFirebase() {
    if (!admin.apps.length) {
            admin.initializeApp({
                credential: admin.credential.cert(serviceAccount),
                databaseURL: "https://jnfdjvnojnf.firebaseio.com"
            });
    }else{
        admin.app();
    }
}

function createFCMPayload(title, message) {
    return {
        notification: {
            title: title,
            body: message,
        },
        android: {
            priority: "high",
        },
        // apns: {
        //     payload: {
        //         aps: {
        //             contentAvailable: true,
        //             sound: "default",
        //         }
        //     }
        // },
        // webpush: {
        //     notification: {
        //         title: title,
        //         body: message,
        //         icon: "https://i.ytimg.com/vi/iosNuIdQoy8/maxresdefault.jpg",
        //         click_action: "https://www.example.com"
        //     },
        //     fcm_options: {
        //         link: "https://www.example.com"
        //     }
        // }
    };
}

// Export the functions to be used in other files
module.exports = {
    initializeFirebase,
    createFCMPayload
};
