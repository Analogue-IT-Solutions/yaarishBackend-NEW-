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
        console.log("All countries:", allCountries);
        return res.render('allCountries', {
            allCountries: allCountries,
            success: req.flash("success"),
            error: req.flash("error"),
        });
    },

    // by_status: async (req, res) => {
    //     const setting = await Setting.findOne();
    //     const countries = await Country.find({ status: req.params.status });
    //     res.render('Country', { countries, setting });
    // },

   
        addCountry: async (req, res) => {
            try {
                const { name, code } = req.body;
    
                // Retrieve the file uploaded for the country icon
                const iconFile = req.files.iconFile;
    
                // Set classification based on the country code
                let classification = "B";
                if (code === "+91") {
                    classification = "A";
                }
    
                // Extract the file extension and generate a filename
                const extension = iconFile.name.split('.').pop();
                const filename = `${Date.now()}.${extension}`;
                const fileContent = iconFile.data;
    
                // Upload the file to S3
                const params = {
                    Bucket: "test-bucket-jonnas", // Replace with your S3 bucket name
                    Key: filename,               // Key for the file (filename)
                    Body: fileContent,           // Content of the file
                    ContentType: iconFile.mimetype, // MIME type of the file
                   // Ensures the image is publicly accessible
                };
    
                await s3.upload(params).promise();
    
                // Save country details in the database (including the filename of the uploaded icon)
                const country = await Country.create({
                    name,
                    code,
                    icon: filename,  // Save the filename (which will be used to fetch the image)
                    classification
                });
    
                if (!country) {
                    req.flash("error", "Error while creating a country");
                    return res.redirect('/admin/country');
                }
    
                req.flash("success", "Country added successfully");
                return res.redirect('/admin/country');
            } catch (error) {
                console.log(error);
                req.flash("error", "Internal server error");
                return res.redirect("/admin/country");
            }
        },

    
        getCountryImage: async (req, res) => {
            try {
                const { filename } = req.params;
    
                // Fetch the image from S3 using the filename stored in the database
                const params = {
                    Bucket: "test-bucket-jonnas", // Replace with your S3 bucket name
                    Key: filename               // The key is the filename (stored in the database)
                };
    
                const data = await s3.getObject(params).promise();
    
              
                res.setHeader("Content-Type", data.ContentType);
                res.send(data.Body); 
            } catch (error) {
                console.error("Error fetching image from S3:", error);
                res.status(500).send("Error fetching image");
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
                req.flash("error", "Error while creating a country");
                return res.redirect('/admin/country');
            }




            country.name = name || country.name;
            country.code = code || country.code;

            let filename = country.icon;


            if (countryIcon) {

                const extension = countryIcon.name.split('.').pop();
                filename = `${Date.now()}.${extension}`;
                const fileContent = countryIcon.data;


                const deleteParams = {
                    Bucket: "test-bucket-jonnas",
                    Key: country.icon
                };
                await s3.deleteObject(deleteParams).promise();


                const uploadParams = {
                    Bucket: "test-bucket-jonnas",
                    Key: filename,
                    Body: fileContent,
                    ContentType: countryIcon.mimetype
                };
                await s3.upload(uploadParams).promise();
            }


            country.icon = filename;
            await country.save();


            req.flash("success", "Country updated successfully");
            return res.redirect('/admin/country');

        } catch (error) {
            console.log(error);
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
            console.log(error);
            req.flash("error", "Internal server error");
            return res.redirect("/admin/country");
        }
    }

};