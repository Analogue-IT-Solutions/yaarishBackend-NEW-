const Service = require("../../../Models/Service.js");
const Category = require("../../../Models/categoriesModel.js");
const AWS = require('aws-sdk');
const { UniqueString } = require('unique-string-generator');

AWS.config.update({
	accessKeyId: process.env.ACCESS_KEY_ID,
	secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
	region: process.env.AWS_REGION
});
const s3 = new AWS.S3();

module.exports = {

	allServices: async (req, res) => {
		const services = await Service.find().populate('category');
		const allCatagories = await Category.find();
		// //console.log(services);
		return res.render('Services', {
			allServices: services,
			allCatagories: allCatagories,
			success: req.flash("success"),
			error: req.flash("error"),
		});
	},

	// by_status : async (req, res) => {
	// 	const setting = await Setting.findOne().skip(0);
	// 	const services = await Service.find({status:req.params.status});
	// 	res.render('admin/service/index',{services,setting});
	// },

	getImageFromS3 : async (fileKey) => {
		try {
			const params = {
				Bucket: "test-bucket-jonnas",
				Key: fileKey
			};
	
			const data = await s3.getObject(params).promise();
			return data.Body; 
		} catch (error) {
			throw new Error(`Error retrieving image from S3: ${error.message}`);
		}
	},


	uploadImageToS3 : async (fileData, fileName, mimeType) => {
		try {
			const params = {
				Bucket: "test-bucket-jonnas",
				Key: fileName,
				Body: fileData,
				ContentType: mimeType,
				
			};
	
			const s3Response = await s3.upload(params).promise();
			return s3Response.Location; 
		} catch (error) {
			throw new Error(`Error uploading image to S3: ${error.message}`);
		}
	},
	
	
	
	
	addService: async (req, res) => {
		try {
			const { name, category, preference } = req.body;
			const iconFile = req.files?.iconFile;
	
			if (!iconFile) {
				req.flash('error', 'No icon file provided.');
				return res.redirect('/admin/service');
			}
	
			const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
			const originalExtension = iconFile.name.split('.').pop().toLowerCase();
	
			if (!allowedExtensions.includes(originalExtension)) {
				req.flash('error', 'Invalid file type. Only JPG, JPEG, PNG, and GIF are allowed.');
				return res.redirect('/admin/service');
			}
	
			const timestamp = Date.now();
			const safeFileName = iconFile.name.replace(/[^a-zA-Z0-9]/g, '_');
			const filename = `Services/${timestamp}_${safeFileName}.${originalExtension}`;
	
			const params = {
				Bucket: 'test-bucket-jonnas',
				Key: filename,
				Body: iconFile.data,
				ContentType: iconFile.mimetype,
				// ACL: 'public-read',
			};
	
			const s3Response = await s3.upload(params).promise();
			const uploadedIconUrl = s3Response.Location;
	
			
			const existingCategory = await Category.findById(category);
			if (!existingCategory) {
				req.flash('error', 'Category not found.');
				return res.redirect('/admin/service');
			}
	
			const service = await Service.create({
				name,
				category,  
				preference,
				icon_path: uploadedIconUrl  
			});
	
			if (!service) {
				req.flash('error', "Error while creating service.");
				return res.redirect('/admin/service');
			}
	
			req.flash('success', "Service added successfully.");
			return res.redirect('/admin/service');
		} catch (error) {
			console.log("Error in addService:", error);
			req.flash('error', "Internal server error.");
			return res.redirect('/admin/service');
		}
	},

	update: async (req, res) => {
		try {
			const serviceId = req.params.id;
			const { name, category, preference  } = req.body;
			const serviceIcon = req.files ? req.files.iconFile : null;

			if (!serviceId) {
				req.flash('error', "Invalid service Id");
				return res.redirect('/admin/service');

			}
			const service = await Service.findById(serviceId);

			if (!service) {
				req.flash('error', "error while creating service");
				return res.redirect('/admin/service');

			}
			let categoryId;
			if (category) {
				const categoryData = await Category.find({ name: category });

				if (!categoryData) {
					req.flash('error', "Category not found");
					return res.redirect('/admin/service');
				}
				categoryId = categoryData._id;
			}


			service.name = name || service.name;
			service.preference = preference === 'on';
			if (categoryId) {
				service.category = categoryId;
			}

			let filename = category.icon;

			if (serviceIcon) {
				const extension = service.name.split('.').pop();
				filename = `${Date.now()}.${extension}`;
				const fileContent = serviceIcon.data;

				const deleteParams = {
					Bucket: "test-bucket-jonnas",
					Key: service.icon

				}
				await s3.deleteObject(deleteParams).promise();

				const uploadParams = {
					Bucket: "test-bucket-jonnas",
					Key: filename,
					Body: fileContent,
					ContentType: serviceIcon.mimetype
				};
				await s3.upload(uploadParams).promise();

			}
			service.icon = filename;
			await service.save();

			req.flash('success', "service updated successfully");
			return res.redirect('/admin/service');


		} catch (error) {
			//console.log(error);
			req.flash("error", "Internal server error");
			return res.redirect("/admin/service");
		}

	},
	delete: async (req, res) => {
		try {
			const id = req.params.id;
			const service = await Service.findById(id);
			if (!service) {
				req.flash("error", "service not found");
				return res.redirect("/admin/service");
			}
			const deleteParams = {
				Bucket: "test-bucket-jonnas",
				Key: service.icon_path
			};
			await s3.deleteObject(deleteParams).promise();
			await Service.findByIdAndDelete(id);
			req.flash("success", "service successfully deleted");
			return res.redirect("/admin/service");

		} catch (error) {
			//console.log(error);
			req.flash("error", "Internal server error");
			return res.redirect("/admin/service");
		}
	}



}