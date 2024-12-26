const bcrypt = require("bcryptjs");

const User = require("../../Models/userModel");

const sendOtp = require('../../middleware/LoginMiddleware');

const otpsend = require('../../middleware/otp');

module.exports = {
    index: async (req, res) => {
        try {
            return res.render("index", {
                success: req.flash("success"),
                error: req.flash("error")
            })
        } catch (error) {
            req.flash("error", "Internal server error");
            return res.redirect("/auth/login");
        }
    },
    login: async (req, res) => {
        try {
            const email = req.body.email;
            const password = req.body.password;
            if (!email || !password) {
                req.flash("error", "Invalid fields");
                return res.redirect("/auth/login");
            }
            const adminExists = await User.findOne({ email });
            if (!adminExists || adminExists.role !== "admin") {
                req.flash("error", "You dont have admin access");
                return res.redirect(("/auth/login"));
            }
            if (adminExists.status === "Inactive") {
                req.flash("error", "Your account is freezed");
                return res.redirect(("/auth/login"));
            }
            const matchedPassword = await bcrypt.compare(password, adminExists.password);
            if (!matchedPassword) {
                req.flash("error", "Password is wrong");
                return res.redirect("/auth/login");
            }
            req.session.isAuth = true;
            req.session.admin = adminExists;
            req.session.save(err => {
                if (err) {
                    return next(err);
                }
                // //console.log("success");
                return res.redirect("/admin/dashboard");
            })
        } catch (error) {
            //console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/auth/login");
        }
    },
    logout: async (req, res) => {
        try {
            req.session.destroy();
            return res.redirect("/auth/login");
        } catch (error) {
            //console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/auth/login");
        }
    },
    forgotPassword: async (req, res) => {
        try {
            return res.render("forgotPassword")
        } catch (error) {
            //console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/auth/post-forgotpassword");
        }
    },

    postforgotpassword: async (req, res) => {
        try {
          const { email } = req.body;
          const user = await User.findOne({ email });
      
          if (!user) {
            req.flash('error', 'Invalid email');
            return res.redirect('/auth/forgotpassword');
          }
      
          const otpResponse = await otpsend.sendOTP(email);
      
          if (!otpResponse.success) {
            console.error('Error sending OTP:', otpResponse.error);
            req.flash('error', 'Failed to send OTP');
            return res.redirect('/auth/forgotpassword');
          }
      
          user.otp = otpResponse.otp;
          user.otpExpire = Date.now() + 300000; // 5 minutes
          user.otp_status = "sent";
          await user.save();
      
          req.flash('success', 'OTP sent to your email');
          res.redirect('/auth/verify/' + user.email);
        } catch (error) {
          console.error('Error in forgot password handler:', error);
          req.flash('error', 'Internal server error');
          res.redirect('/auth/forgotpassword');
        }
      },


    verifyget: async (req, res) => {
        const email = req.params.email;
        // console.log(email);
        res.render('enterotp', {
            title: 'Verify OTP',
            email
        });
    },
    verify: async (req, res) => {
        try {
            console.log("verify");
            const email = req.body.email;
            console.log("email", email);
            const user = await User.findOne({ email });
            if (!user) {
                req.flash('error', 'Invalid email');
                return res.redirect('/admin/forgotpassword');
            }
            const otp = req.body.otp;
            if (otp !== user.otp) {
                req.flash('error', 'Invalid OTP');
                return res.redirect('/admin/verify/' + user.email);
            }
            if (user.otpExpire < Date.now()) {
                req.flash('error', 'OTP expired');
                return res.redirect('/admin/verify/' + user.email);
            }
            user.otpstatus = 'verified';
            await user.save();
            req.flash('success', 'OTP verified');
            res.redirect('/admin/resetpassword/' + user._id);
        } catch (error) {
            console.error('Error sending email123456:', error);
            req.flash('error', 'Internal server error');
            res.redirect('/admin/forgotpassword');
        }
    },

    resendotp: async (req, res) => {
        try {
            const email = req.query.email;
            const user = await User.findOne({ email });
            if (!user) {
                req.flash('error', 'Invalid email');
                return res.redirect('/admin/forgotpassword');
            }
            const otp = await otpsend.sendOTP(email);
            user.otp = otp.otp;
            user.otpExpire = Date.now() + 300000; // 5 minutes
            user.otpstatus = 'send';
            await user.save();
            req.flash('success', 'OTP sent to your email');
            res.redirect('/admin/verify/' + user.email);
        }
        catch (error) {
            console.error('Error sending email:', error);
            req.flash('error', 'Internal server error');
            res.redirect('/admin/forgotpassword');
        }
    },


    resetpasswordget: async (req, res) => {
        const { id } = req.params;
        res.render('resetpassword', {
            title: 'Reset Password',
            id
        });
    },
    resetpassword: async (req, res) => {
        try {
            const { id } = req.params;
            const user = await User.findById(id);
            if (!user) {
                req.flash('error', 'Invalid email');
                return res.redirect('/admin/forgotpassword');
            }
            if (user.status === 'Admin') {
                req.flash('error', 'You Dont have permission to access this page');
                return res.redirect('/admin/login');
            }
            const password = req.body.password;
            const confirmPassword = req.body.confirmPassword;
            if (password !== confirmPassword) {
                req.flash('error', 'Password not match');
                return res.redirect('/admin/resetpassword/' + user._id);
            }
            if (user.otpstatus !== 'verified') {
                req.flash('error', 'OTP not verified');
                return res.redirect('/admin/verify/' + user.email);
            }
            const hashedPassword = await bcrypt.hash(password, 10);
            user.password = hashedPassword;
            user.otpstatus = 'reset';
            await user.save();
            req.flash('success', 'Password reset successfully');
            res.redirect('/admin/login');

        } catch (error) {
            console.error('Error sending email:', error);
            req.flash('error', 'Internal server error');
            res.redirect('/admin/forgotpassword');
        }
    },






    ServiceProviderPrivacyPolicy: async (req, res) => {
        const allSettings = await Setting.findOne();
        // //console.log(allSettings);
        return res.render("ServiceProviderPrivacyPolicy", {
            allSettings: allSettings
        });
    },
    userPrivacyPolicy: async (req, res) => {
        const allSettings = await Setting.findOne();
        // //console.log(allSettings);
        return res.render("userPrivacyPolicy", {
            allSettings: allSettings
        });
    },
    // deleteAccountPolicy: async (req, res) => {
    //     const allSettings = await Setting.findOne();
    //     // //console.log(allSettings.deleteAccountPolicy);
    //     return res.render("deleteAccountPolicy", {
    //         deleteAccountPolicy: allSettings.deleteAccountPolicy
    //     });
    // }, 

}