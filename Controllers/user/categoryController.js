const Category = require('../../Models/categoriesModel');
const Service = require('../../Models/Service');
const User = require('../../Models/userModel');
const SelectedCategory = require('../../Models/selectedCategory');
const jwt = require("jsonwebtoken");
const mongoose = require('mongoose')


module.exports = {
    getCategories: async (req, res) => {
		try {
			const categories = await Category.find().select(['name', 'status', 'icon_path']);

			res.status(200).json({ categories });
		} catch (error) {
			res.status(500).json({ message: 'Error fetching categories', error });
		}
	},

	getCategoriesbyId : async (req, res) => {
		try {
			const { id } = req.params;
			
			
			const category = await Category.findById(id).select('_id category');
			
			if (!category) {
				return res.status(404).json({ message: 'Category not found' });
			}
			
			
			const services = await Service.find({ categoryId: id }).select('_id name description'); // Modify fields as needed
			
			res.status(200).json({
				message: 'Category and services retrieved successfully',
				category: {
					_id: category._id,
					category: category.category
				},
				services: services
			});
			
		} catch (error) {
			console.error('Error fetching category and services:', JSON.stringify(error, Object.getOwnPropertyNames(error)));
			res.status(500).json({ message: 'Error fetching category and services', error: JSON.stringify(error, Object.getOwnPropertyNames(error)) });
		}
	},

	Select_categories: async (req, res) => {
		try {
			const { categoryIds } = req.body;
			const { userId } = req.params;
	
			console.log("User ID received from params:", userId);
			console.log("Category IDs received:", categoryIds);
	
			const validCategoryIds = categoryIds
				.filter(id => mongoose.Types.ObjectId.isValid(id))
				.map(id => new mongoose.Types.ObjectId(id));
	
			if (validCategoryIds.length === 0) {
				return res.status(400).json({ message: "Invalid category IDs provided" });
			}
	
			const categories = await Category.find({ _id: { $in: validCategoryIds }, status: 'Active' }).select('name');
			const categoryNames = categories.map(category => category.name);
	
			console.log("Category Names to be saved:", categoryNames);
	
			const updateResult = await User.updateOne(
				{ _id: userId },
				{ $set: { categories: categoryNames } }
			);
	
			console.log("Update Operation Result:", updateResult);
	
			const selectedCategory = new SelectedCategory({
				userId: new mongoose.Types.ObjectId(userId),
				categoryIds: validCategoryIds
			});
	
			await selectedCategory.save();
			console.log("Selected Categories saved in table");
	
			const updatedUser = await User.findById(userId);
			console.log("Updated User Document:", updatedUser);
	
			return res.status(200).json({ message: "Categories updated successfully", user: updatedUser });
	
		} catch (error) {
			console.error("Error in Select_categories:", error.message);
			return res.status(500).json({ message: "Server error", error: error.message });
		}
	}
	  
}; 