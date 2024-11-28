const bcrypt = require("bcryptjs");

const User = require("../../Models/userModel");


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
            if (!adminExists || !adminExists.role === "admin") {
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
            return res.redirect("/auth/login");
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