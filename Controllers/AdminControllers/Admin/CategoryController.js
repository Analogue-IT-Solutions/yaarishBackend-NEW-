const Category = require("../../../Models/categoriesModel.js");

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



			const iconFile = req.files.categoryPicture;
			const extension = iconFile.name.split('.').pop();
			const filename = `${Date.now()}.${extension}`;
			const fileContent = iconFile.data;

			const params = {
				Bucket: "test-bucket-jonnas",
				Key: filename,
				Body: fileContent,
				ContentType: iconFile.mimetype
			};

			await s3.upload(params).promise();
			const category = await Category.create({ name, icon: filename });
			if (!category) {
				req.flash('error', "error while creating category");
				return res.redriect('/admin/category');
			}
			req.flash('success', "category added successfully");
			return res.redirect('/admin/category');
		} catch (error) {
			console.log(error);
			req.flash('error', "Internal server error");
			return res.redirect('/admin/category');
		}
	},

	update: async (req, res) => {
		try {
			const categoryId = req.params.id;
			const { name } = req.body;
			const categoryIcon = req.files ? req.files.iconFile : null;

			if (!categoryId) {
				req.flash('error', "Invalid category Id");
				return res.redirect('/admin/category');

			}
			const category = await Category.findById(categoryId);

			if (!category) {
				req.flash('error', "error while creating category");
				return res.redirect('/admin/category');

			}

			if (name && !isValidCategoryName(name)) {
				req.flash('error', "Category name must contain only letters and be between 3 to 30 characters.");
				return res.redirect('/admin/category');
			}

			category.name = name || category.name;

			let filename = category.icon;

			if (categoryIcon) {
				const extension = categoryIcon.name.split('.').pop();
				filename = `${Date.now()}.${extension}`;
				const fileContent = categoryIcon.data;

				const deleteParams = {
					Bucket: "test-bucket-jonnas",
					key: category.icon

				}
				await s3.deleteObject(deleteParams).promise();

				const uploadParams = {
					Bucket: "test-bucket-jonnas",
					Key: filename,
					Body: fileContent,
					ContentType: categoryIcon.mimetype
				};
				await s3.upload(uploadParams).promise();

			}
			category.icon = filename;
			await category.save();

			req.flash('success', "category updated successfully");
			return res.redirect('/admin/cateogry');


		} catch (error) {
			console.log(error);
			req.flash("error", "Internal server error");
			return res.redirect("/admin/category");
		}

	},

	delete: async (req, res) => {
		try {
			const id = req.params.id;

           
			const category = await Category.findById(id);

			if (!category) {
				req.flash("error", "category not found");
				return res.redirect("/admin/category");

			}

			let filename = category.icon;

			if (req.files && req.files.iconFile) {
				const iconFile = req.files.iconFile;
				const extension = iconFile.name.split('.').pop();
				filename = `${Date.now()}.${extension}`;
				const fileContent = iconFile.data;

				const deleteParams = {
					Bucket: "test-bucket-jonnas",
					Key: category.icon
				};
				await s3.deleteObject(deleteParams).promise();

				const uploadParams = {
					Bucket: "test-bucket-jonnas",
					Key: filename,
					Body: fileContent,
					ContentType: iconFile.mimetype
				};
				await s3.upload(uploadParams).promise();

				category.icon = filename;
				await category.save();

			}

			await Category.findByIdAndDelete(id);

			if (!req.files || !req.files.iconFile) {
				const deleteParams = {
					Bucket: "test-bucket-jonnas",
					Key: category.icon
				};
				await s3.deleteObject(deleteParams).promise();
			}

			req.flash("success", "category successfully deleted");
			return res.redirect("/admin/category");

		} catch (error) {
			console.log(error);
			req.flash("error", "Internal server error");
			return res.redirect("/admin/category");
		}
	}


}; 
