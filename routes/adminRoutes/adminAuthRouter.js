const   adminAuthRouter = require("express").Router();

const adminAuthController = require("../../Controllers/AdminControllers/adminAuthController");

adminAuthRouter.get("/login", adminAuthController.index);
adminAuthRouter.post("/loginpost",adminAuthController.login);
adminAuthRouter.get("/logout", adminAuthController.logout);
adminAuthRouter.get("/forgotpassword", adminAuthController.forgotPassword);
adminAuthRouter.post('/post-forgotpassword', adminAuthController.postforgotpassword);
adminAuthRouter.get('/forgotpassword/resendotp', adminAuthController.resendotp);
adminAuthRouter.get('/resetpassword/:id', adminAuthController.resetpasswordget);
adminAuthRouter.post('/resetpassword/:id', adminAuthController.resetpassword);
adminAuthRouter.get('/verify/:email', adminAuthController.verifyget);
adminAuthRouter.post('/verify', adminAuthController.verify);

adminAuthRouter.get("/privacypolicy", adminAuthController.ServiceProviderPrivacyPolicy);
adminAuthRouter.get("/userprivacypolicy", adminAuthController.userPrivacyPolicy);
// adminAuthRouter.get("/deleteaccountpolicy", adminAuthController.deleteAccountPolicy);

module.exports = adminAuthRouter;