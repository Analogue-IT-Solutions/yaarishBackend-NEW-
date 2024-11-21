// const Setting = require("../../Models/Se");
const Country = require("../../Models/Country.js");
const AWS = require('aws-sdk');
const { UniqueString } = require('unique-string-generator');

// Configure AWS S3 once
AWS.config.update({
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION
});
const s3 = new AWS.S3();

const isValidCategoryName = (name) => {
    const regex = /^[A-Za-z]{3,30}$/;
    return regex.test(name);
};

module.exports = {
    allCountries: async (req, res) => {
        const allCountries = await Country.find();
        //console.log("All countries:", allCountries);
        return res.render('allCountries', {
            allCountries: allCountries,
            success: req.flash("success"),
            error: req.flash("error"),
        });
    },


   
    addCountry: async (req, res) => {
        try {
            const { name, code } = req.body;
            const iconFile = req.files?.iconFile;
            if (!iconFile) {
                req.flash("error", "No icon file provided.");
                return res.redirect('/admin/country');
            }
    
            const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
            const originalExtension = iconFile.name.split('.').pop().toLowerCase();
    
            if (!allowedExtensions.includes(originalExtension)) {
                req.flash("error", "Invalid file type. Only JPG, JPEG, PNG, and GIF are allowed.");
                return res.redirect('/admin/country');
            }
    
            const timestamp = Date.now();
            const safeFileName = iconFile.name.replace(/[^a-zA-Z0-9]/g, '_');
            const filename = `countries/${timestamp}_${safeFileName}.${originalExtension}`;
    
            const uploadParams = {
                Bucket: "test-bucket-jonnas",
                Key: filename,
                Body: iconFile.data,
                ContentType: iconFile.mimetype,
            };
    
            const s3Response = await s3.upload(uploadParams).promise();
            //console.log("S3 Upload Response:", s3Response);
    
            const country = await Country.create({
                name,
                code,
                icon: s3Response.Location, 
                classification: code === "+91" ? "A" : "B"
            });
    
            if (!country) {
                req.flash("error", "Error while creating country");
                return res.redirect('/admin/country');
            }
    
            req.flash("success", "Country added successfully");
            return res.redirect('/admin/country');
        } catch (error) {
            //console.log("Error in addCountry:", error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/country");
        }
    },
    
    
    

    

    update: async (req, res) => {
        try {
            const countryId = req.params.id;
            const { name, code } = req.body;
            const countryIcon = req.files ? req.files.iconFile : null;
    
            if (!countryId) {
                req.flash("error", "Invalid country Id");
                return res.redirect("/admin/country");
            }
    
            const country = await Country.findById(countryId);
            if (!country) {
                req.flash("error", "Country not found");
                return res.redirect('/admin/country');
            }
    
            country.name = name || country.name;
            country.code = code || country.code;
    
            let filename = country.icon;
    
            if (countryIcon) {
                const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
                const originalExtension = countryIcon.name.split('.').pop().toLowerCase();
    
                if (!allowedExtensions.includes(originalExtension)) {
                    req.flash("error", "Invalid file type. Only JPG, JPEG, PNG, and GIF are allowed.");
                    return res.redirect('/admin/country');
                }
    
                const timestamp = Date.now();
                const safeFileName = countryIcon.name.replace(/[^a-zA-Z0-9]/g, '_');
                filename = `countries/${timestamp}_${safeFileName}.${originalExtension}`;
    
                if (country.icon) {
                    const deleteParams = {
                        Bucket: "test-bucket-jonnas",
                        Key: country.icon,
                    };
                    await s3.deleteObject(deleteParams).promise();
                }
    
                const uploadParams = {
                    Bucket: "test-bucket-jonnas",
                    Key: filename,
                    Body: countryIcon.data,
                    ContentType: countryIcon.mimetype,
                };
    
                await s3.upload(uploadParams).promise();
            }
    
            country.icon = filename;
            await country.save();
    
            req.flash("success", "Country updated successfully");
            return res.redirect('/admin/country');
        } catch (error) {
            //console.log("Error in updateCountry:", error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/country");
        }
    },


    delete: async (req, res) => {
        try {
            const id = req.params.id;


            const country = await Country.findById(id);

            if (!country) {
                req.flash("error", "Country not found");
                return res.redirect("/admin/country");
            }

            let filename = country.icon;


            if (req.files && req.files.iconFile) {
                const iconFile = req.files.iconFile;
                const extension = iconFile.name.split('.').pop();
                filename = `${Date.now()}.${extension}`;
                const fileContent = iconFile.data;


                const deleteParams = {
                    Bucket: "test-bucket-jonnas",
                    Key: country.icon
                };
                await s3.deleteObject(deleteParams).promise();


                const uploadParams = {
                    Bucket: "test-bucket-jonnas",
                    Key: filename,
                    Body: fileContent,
                    ContentType: iconFile.mimetype
                };
                await s3.upload(uploadParams).promise();


                country.icon = filename;
                await country.save();
            }


            await Country.findByIdAndDelete(id);


            if (!req.files || !req.files.iconFile) {
                const deleteParams = {
                    Bucket: "test-bucket-jonnas",
                    Key: country.icon
                };
                await s3.deleteObject(deleteParams).promise();
            }

            req.flash("success", "Country successfully deleted");
            return res.redirect("/admin/country");

        } catch (error) {
            //console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/country");
        }
    }

};