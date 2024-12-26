const express = require("express");
const router = express.Router();
const UserController = require('../../Controllers/user/UserController');

router.get('/privacy-policy', UserController.getPrivacyPolicy);
router.get('/refund-policy', UserController.getRefundPolicy);
router.get('/terms-and-conditions', UserController.getTermsAndConditions);
router.get('/helpandsupport', UserController.HelpAndSupport);
router.get('/about-us', UserController.getAboutUs);
router.get('/deleteAccountPolicy', UserController.DeleteAccountPolicy);

module.exports = router;