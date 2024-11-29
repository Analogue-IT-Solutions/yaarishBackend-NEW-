const Service = require("../../../Models/Service.js");
const Category = require("../../../Models/categoriesModel.js");
const AWS = require('aws-sdk');
const { uploadFile, deleteFile } = require("../../../middleware/awsMiddleware.js");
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



	addService: async (req, res) => {
		try {

			const { name, category, preference } = req.body;
			const servicePicture = req.files ? req.files.servicePicture : null
			const categoryExists = await Category.findById(category);
			if (!categoryExists) {
				req.flash("error", "Invalid category provided");
				return res.redirect(`/admin/category/${category}`);
			}
			if (!servicePicture) {
				req.flash("error", "Pic is required");
				return res.redirect(`/admin/category/${category}`);
			}

			const picturePicturePath = await uploadFile(servicePicture, "test-bucket-jonnas", "service");
			if (!picturePicturePath) {
				req.flash("error", "Invalid picture while uploading");
				return res.redirect(`/admin/category/${category}`);
			}


			await Service.create({
				name: name,
				category: category,
				// preference: preference || false,
				icon_path: picturePicturePath,
				status: 'Active'
			});

			req.flash("success", "Service and image uploaded successfully");
			return res.redirect(`/admin/category/${category}`);
		} catch (error) {
			console.log(error);
			req.flash("error", "Internal server error");
			return res.redirect("/admin/dashboard");
		}
	},

	getServices: async (req, res) => {
		try {
			const services = await Service.find();
			return res.status(200).json({ services });
		} catch (error) {
			console.log(error);
			return res.status(500).json({ message: "Internal server error" });
		}
	},

	update: async (req, res) => {
		try {
			const serviceId = req.params.id;
			console.log(req.body)
			const { name, category, status } = req.body;
			console.log(name, category, status);
			const serviceIcon = req.files ? req.files.servicePicture : null;
			
			const categoryExists = await Category.findById(category);
			if (!categoryExists) {
				req.flash("error", "Invalid category provided");
				return res.redirect(`/admin/category/${category}`);
			}
	
			if (!serviceId) {
				req.flash('error', "Invalid service Id");
				return res.redirect(`/admin/category/${category}`);
			}
	
			const service = await Service.findById(serviceId);
			if (!service) {
				req.flash('error', "Service not found");
				return res.redirect(`/admin/category/${category}`);
			}
	
			if (name) {
				service.name = name;
			}
	
			if (status) {
				service.status = status;
			} else {
				service.status = service.status || 'Active';
			}
	
			if (serviceIcon) {
				await deleteFile(service.icon, "test-bucket-jonnas", "service");
				const picturePicturePath = await uploadFile(serviceIcon, "test-bucket-jonnas", "category");
				service.icon = picturePicturePath;
			}
	
			await service.save();
	
			req.flash('success', "Service updated successfully");
			return res.redirect(`/admin/category/${category}`);
	
		} catch (error) {
			console.log("Error in update service:", error);
			req.flash("error", "Internal server error");
			return res.redirect(`/admin/dashboard`);
		}
	},
	

	delete: async (req, res) => {
		try {
			const serviceId = req.params.id;
			

			if (!serviceId) {
				req.flash("error", "Invalid Service ID");
				return res.redirect('admin/service');
			}

			const service = await Service.findById(serviceId);

			if (!service) {
				req.flash("error", "Category not found");
				return res.redirect('admin/service');
			}

			if (service.icon) {
				const deleteParams = {
					Bucket: "test-bucket-jonnas",
					Key: service.icon.split('/').pop()
				};

				await s3.deleteObject(deleteParams).promise();
			}

			await Service.findByIdAndDelete(serviceId);

			req.flash("success", "service successfully deleted");
			return res.redirect('admin/service');

		} catch (error) {
			//console.log(error);
			req.flash("error", "Internal server error");
			return res.redirect('admin/service');
		}
	}



}