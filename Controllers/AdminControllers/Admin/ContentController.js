const settings = require('../../../Models/settings');


module.exports = {
    settings: async (req, res) => {
        try {
            const allSettings = await settings.findOne();
            return res.render("settings", {
                userPrivacyPolicy: allSettings.userPrivacyPolicy,
                userTermsAndConditions: allSettings.userTermsAndConditions,
                ServiceProviderPrivacyPolicy: allSettings.ServiceProviderPrivacyPolicy,
                ServiceProviderTermsAndConditions: allSettings.ServiceProviderTermsAndConditions,
                AboutUsUser: allSettings.AboutUsUser,
                AboutUsServiceProvider: allSettings.AboutUsServiceProvider,
                HelpUsUser: allSettings.HelpUsUser,
                HelpUsServiceProvider: allSettings.HelpUsServiceProvider,
                settingsId: allSettings._id,
                email: allSettings.email,
                phone: allSettings.phone,
                initialAmount: allSettings.initialAmount,
                success: req.flash("success"),
                error: req.flash("error")
            })
        } catch (error) {
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    },


    Update_settings: async (req, res) => {
        try {
            const settingsId = req.params.id;
            const {
                userTermsAndConditions, userPrivacyPolicy, ServiceProviderPrivacyPolicy, ServiceProviderTermsAndConditions, AboutUsServiceProvider,
                AboutUsUser, HelpUsUser, HelpUsServiceProvider,email,phone,initialAmount
            } = req.body;
            if (!settingsId) {
                req.flash("error", "Invalid settings Id");
                return res.redirect("/admin/settings");
            }
            const allSettings = await settings.findById(settingsId);
            if (!allSettings) {
                req.flash("error", "Invalid settings Id");
                return res.redirect("/admin/settings");
            }
            allSettings.userPrivacyPolicy = userPrivacyPolicy || allSettings.userPrivacyPolicy;
            allSettings.userTermsAndConditions = userTermsAndConditions || allSettings.userTermsAndConditions;
            allSettings.ServiceProviderPrivacyPolicy = ServiceProviderPrivacyPolicy || allSettings.ServiceProviderPrivacyPolicy;
            allSettings.ServiceProviderTermsAndConditions = ServiceProviderTermsAndConditions || allSettings.ServiceProviderTermsAndConditions;
            allSettings.AboutUsUser = AboutUsUser || allSettings.AboutUsUser;
            allSettings.AboutUsServiceProvider = AboutUsServiceProvider || allSettings.AboutUsServiceProvider;
            allSettings.HelpUsUser = HelpUsUser || allSettings.HelpUsUser;
            allSettings.HelpUsServiceProvider = HelpUsServiceProvider || allSettings.HelpUsServiceProvider;
            allSettings.email = email || allSettings.email;
            allSettings.phone = phone || allSettings.phone;
            allSettings.initialAmount = initialAmount || allSettings.initialAmount
            await allSettings.save()
            req.flash("success", "settings updated successfully");
            return res.redirect("/admin/settings");
        } catch (error) {
            req.flash("error", "Internal server error");
            return res.redirect("/admin/dashboard");
        }
    }

};
