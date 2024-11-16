const { mongoose, Schema, model } = require('mongoose')


const SettingsSchema = new mongoose.Schema({
    userPrivacyPolicy: { type: String, required: false },
    userTermsAndConditions: { type: String, required: false },
    ServiceProviderPrivacyPolicy: { type: String, required: false },
    ServiceProviderTermsAndConditions: { type: String, required: false },
    AboutUsUser: { type: String, required: false },
    AboutUsServiceProvider: { type: String, required: false },
    HelpUsUser: { type: String, required: false },
    HelpUsServiceProvider: { type: String, required: false },
}, {
    timestamps: true,
});

const Settings = mongoose.model('Settings', SettingsSchema);

module.exports = Settings;