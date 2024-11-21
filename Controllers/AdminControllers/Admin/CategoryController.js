const Category = require("../../../Models/categoriesModel.js");
const SubCategory = require("../../../Models/Service.js");

const AWS = require('aws-sdk');
const { UniqueString } = require('unique-string-generator');

AWS.config.update({
	accessKeyId: process.env.ACCESS_KEY_ID,
	secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
	region: process.env.AWS_REGION
});
const s3 = new AWS.S3();


const isValidCategoryName = (name) => {
	const regex = /^[A-Za-z]{3,30}$/;
	return regex.test(name);
};


module.exports = {

	allCatagories: async (req, res) => {
		const categories = await Category.find().sort({ createdAt: -1 });
		return res.render('Categories', {
			allCategories: categories,
			success: req.flash("success"),
			error: req.flash("error"),
		});
	},




	// by_status: async (req, res) => {
	// 	const setting = await Setting.findOne().skip(0);
	// 	const Categories = await Category.find({ status: req.params.status });
	// 	res.render('admin/category', { Categories, setting });
	// },

	addCategory: async (req, res) => {
		try {
			const { name } = req.body;
			if (!name || !isValidCategoryName(name)) {
				req.flash('error', "Category name must contain only letters and be between 3 to 30 characters.");
				return res.redirect('/admin/category');
			}
	
			const iconFile = req.files?.categoryPicture;
			if (!iconFile) {
				req.flash('error', "No category picture provided.");
				return res.redirect('/admin/category');
			}
	
			const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
			const originalExtension = iconFile.name.split('.').pop().toLowerCase();
	
			if (!allowedExtensions.includes(originalExtension)) {
				req.flash('error', 'Invalid file type. Only JPG, JPEG, PNG, and GIF are allowed.');
				return res.redirect('/admin/category');
			}
	
			const timestamp = Date.now();
			const safeFileName = iconFile.name.replace(/[^a-zA-Z0-9]/g, '_');
			const fileExtension = originalExtension;
			const filename = `categories/${timestamp}_${safeFileName}.${fileExtension}`;
	
			const params = {
				Bucket: "test-bucket-jonnas",
				Key: filename,
				Body: iconFile.data,
				ContentType: iconFile.mimetype,
			};
	
			const s3Response = await s3.upload(params).promise();
			//console.log("S3 Upload Response:", s3Response);
	
			const category = await Category.create({ name, icon: s3Response.Location });
			if (!category) {
				req.flash('error', "Error while creating category.");
				return res.redirect('/admin/category');
			}
	
			req.flash('success', "Category added successfully.");
			return res.redirect('/admin/category');
		} catch (error) {
			//console.log("Error in addCategory:", error);
			req.flash('error', "Internal server error.");
			return res.redirect('/admin/category');
		}
	},

	update: async (req, res) => {
		try {
			const categoryId = req.params.id;
			const { name } = req.body;
			const categoryIcon = req.files ? req.files.categoryPicture : null;
	
			if (!categoryId) {
				req.flash('error', "Invalid category Id");
				return res.redirect('/admin/category');
			}
	
		
			const category = await Category.findById(categoryId);
	
			if (!category) {
				req.flash('error', "Category not found");
				return res.redirect('/admin/category');
			}

			if (name) {
				if (!isValidCategoryName(name)) {
					req.flash('error', "Category name must contain only letters and be between 3 to 30 characters.");
					return res.redirect('/admin/category');
				}
				category.name = name;
			}
	
			
			if (categoryIcon) {
				const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];
				const originalExtension = categoryIcon.name.split('.').pop().toLowerCase();
	
				if (!allowedExtensions.includes(originalExtension)) {
					req.flash('error', 'Invalid file type. Only JPG, JPEG, PNG, and GIF are allowed.');
					return res.redirect('/admin/category');
				}
	
				const timestamp = Date.now();
				const safeFileName = categoryIcon.name.replace(/[^a-zA-Z0-9]/g, '_');
				const filename = `categories/${timestamp}_${safeFileName}.${originalExtension}`;
				const fileContent = categoryIcon.data;
	
				
				if (category.icon) {
					const oldIconKey = category.icon.split('/').pop();  
					const deleteParams = {
						Bucket: 'test-bucket-jonnas',
						Key: oldIconKey
					};
					await s3.deleteObject(deleteParams).promise();
				}
	
			
				const uploadParams = {
					Bucket: 'test-bucket-jonnas',
					Key: filename,
					Body: fileContent,
					ContentType: categoryIcon.mimetype,
				};
				const uploadResponse = await s3.upload(uploadParams).promise();
	
				
				category.icon = uploadResponse.Location;
			}
	
			await category.save();
	
			req.flash('success', "Category updated successfully");
			return res.redirect('/admin/category');
	
		} catch (error) {
			console.log("Error in updateCategory:", error);
			req.flash("error", "Internal server error");
			return res.redirect("/admin/category");
		}
	},

	delete: async (req, res) => {
		try {
			const categoryId = req.params.id;
	
			if (!categoryId) {
				req.flash("error", "Invalid category ID");
				return res.redirect("/admin/category");
			}
	
			const category = await Category.findById(categoryId);
	
			if (!category) {
				req.flash("error", "Category not found");
				return res.redirect("/admin/category");
			}
	
			if (category.icon) {
				const deleteParams = {
					Bucket: "test-bucket-jonnas",
					Key: category.icon
				};
				await s3.deleteObject(deleteParams).promise();
			}
	
			await Category.findByIdAndDelete(categoryId);
	
			req.flash("success", "Category successfully deleted");
			return res.redirect("/admin/category");
		} catch (error) {
			console.error("Error in delete:", error);
			req.flash("error", "Internal server error");
			return res.redirect("/admin/category");
		}
	},
	oneCategory: async (req, res) => {
		try {
			const categoryId = req.params.id;
	
			if (!categoryId) {
				req.flash("error", "Invalid category ID");
				return res.redirect("/admin/category");
			}
	
			const category = await Category.findById(categoryId);
			const subcategories = await SubCategory.find({ category: categoryId });
			const allCategories = await Category.find();
	
			if (!category) {
				req.flash("error", "Category not found");
				return res.redirect("/admin/category");
			}
	
			return res.render("onecategory", {
				category,
				subcategories,
				allCategories,
				success: req.flash("success"),
				error: req.flash("error")
			});
		} catch (error) {
			console.error("Error in oneCategory:", error);
			req.flash("error", "Internal server error");
			return res.redirect("/admin/category");
		}
	}
	


}; 
