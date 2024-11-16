const User = require('../../Models/userModel');
const Country = require('../../Models/Country');
const  {generateToken, isAuthenticated, isAdmin, isUnAuthenticated, validPhoneNumber, isValidPassword, validEmail  } = require('../../middleware/authMiddleware');
const { body, validationResult } = require('express-validator');
const jwt = require("jsonwebtoken");
// const { body } = require('express-validator');
const mongoose = require('mongoose');
const { initializeFirebase, createFCMPayload } = require('../../utilis/fcmService');
// var serviceAccount = require('../fcm2.json');
const bcrypt = require("bcryptjs");

module.exports = {

	get_country: async (req, res) => {
		const countries = await Country.find({ status: 'Active' }).select(['name', 'icon', 'code']);
		for (const country of countries) {
			country.icon = country.icon_path;
		}
		if (countries) {
			return res.status(200).json({ countries: countries });
		}
		return res.status(400).json({ error: 'No Country Found' });
	},

	register: async (req, res) => {
		// Validation steps
		await body('name')
			.notEmpty().withMessage('Name is required').bail()
			.isLength({ min: 4 }).withMessage('Name must be at least 4 characters long')
			.run(req);
	
		await body('email')
			.notEmpty().withMessage('Email is required').bail()
			.isEmail().withMessage('Valid email is required')
			.run(req);
	
		await body('phone')
			.notEmpty().withMessage('Phone Number is required').bail()
			.matches(/^[6-9]\d{9}$/).withMessage('Phone Number must be a valid 10-digit Indian number starting with 6-9')
			.run(req);
	
		await body('role')
			.notEmpty().withMessage('Role is required').bail()
			.isIn(['user', 'service_provider', 'admin']).withMessage('Role must be user, service_provider, admin')
			.run(req);
	
		await body('country_id')
			.optional({ checkFalsy: true })
			.custom(async (value, { req }) => {
				const country_id = req.body.country_id;
	
				if (country_id) {
					if (!mongoose.isValidObjectId(country_id)) {
						throw new Error('Invalid Country Id format');
					}
	
					const country = await Country.findById(country_id);
					if (!country) {
						throw new Error('The specified Country Id does not exist');
					}
				}
	
				return true;
			})
			.run(req);
	
		const errors = validationResult(req);
		if (!errors.isEmpty()) {
			return res.status(400).json({ errors: errors.array() });
		}
	
		const { role, name, email, phone, country_id, fcm_token, icon, activeRole } = req.body;
	
		const userExists = await User.findOne({ $or: [{ email }, { phone }] });
		console.log('User exists?', userExists);
	
		const otp = 1234; // Set the OTP here
	
		if (!userExists) {
			// Create new user
			const newUser = await User.create({
				role,
				name,
				email,
				phone,
				country_id,
				icon,
				otp,
				status: 'Pending',
				otp_status: 'Sent',
				activeRole
			});
	
			// Check if user was created
			if (newUser) {
				console.log('New user created:', newUser); // Debugging log
	
				newUser.user_id = newUser._id;
	
				if (fcm_token) {
					newUser.fcm_tokens = [fcm_token];
				}
	
				await newUser.save();
	
				const token = generateToken(newUser._id);
	
				// Log the response object to ensure OTP is included
				console.log('Response:', {
					message: "Registration Successful",
					token,
					userId: newUser._id,
					activeRole,
					otp  
				});
	
				return res.status(200).json({
					message: "Registration Successful",
					token,
					userId: newUser._id,
					activeRole,
					otp  
				});
			} else {
				return res.status(400).json({ message: "Invalid User Data" });
			}
		} else {
			return res.status(400).json({ message: "User already registered", otp })
		}
	},
	
	
	proof_verification : async (req, res) => {
		try {
			
			if (req.user.activeRole !== "service_provider") {
				return res.status(403).json({ message: "Access denied: Only active service providers can perform proof verification." });
			}
	
			const { aadhar_no, passport_no, drivers_license_no } = req.body;
	
			
			const userCountry = await Country.findOne({ code: req.user.country_code });
			if (!userCountry) {
				return res.status(404).json({ message: "Country not found for the user." });
			}
	
			
			if (userCountry.classification === "A") {
				await body('aadhar_no')
					.notEmpty().withMessage('Aadhar number is required')
					.isLength({ min: 12, max: 12 }).withMessage('Aadhar number must be exactly 12 digits long')
					.isNumeric().withMessage('Aadhar number must contain only numbers')
					.run(req);
			}
	
			if (userCountry.classification === "B") {
				await body('passport_no')
					.notEmpty().withMessage('Passport number is required')
					.matches(/^[A-Z][0-9]{7}$/).withMessage('Passport number must start with one letter followed by seven digits')
					.run(req);
			}
	
			
			if (req.user.services.includes("Driving")) {
				await body('drivers_license_no')
					.notEmpty().withMessage("Driver's license is required")
					.isLength({ min: 16, max: 16 }).withMessage("Driver's license must be 16 characters long")
					.matches(/^[A-Za-z0-9]+$/).withMessage("Driver's license can contain both alphabets and numbers")
					.run(req);
			}
	
			
			const errors = validationResult(req);
			if (!errors.isEmpty()) {
				return res.status(400).json({ errors: errors.array() });
			}
	
			
			const user = await User.findById(req.user.id);
			if (!user) {
				return res.status(404).json({ message: "User not found" });
			}
	
			
			user.aadhar_no = aadhar_no || user.aadhar_no;
			user.passport_no = passport_no || user.passport_no;
			user.drivers_license_no = drivers_license_no || user.drivers_license_no;
			user.status = "Active";
			await user.save();
	
			return res.status(200).json({ message: "Proof verification added successfully" });
		} catch (error) {
			console.error(error);
			return res.status(500).json({ message: "Server error", error: error.message });
		}
	},
	

	login: async (req, res) => {
		try {
			const { phone, password, role } = req.body;
			const errors = [];
	
			if (!['user', 'service_provider', 'admin'].includes(role)) {
				errors.push({ msg: 'Role should be assigned' });
			}
	
			const phoneRegex = /^[6-9]\d{9}$/;
			if (!phone || !phoneRegex.test(phone)) {
				errors.push({ msg: 'Phone Number must be a valid 10-digit Indian number starting with 6-9' });
			}
	
			if (!password || password.length < 6) {
				errors.push({ msg: 'Password must be at least 6 characters long' });
			}
	
			if (errors.length > 0) {
				return res.status(400).json({ errors });
			}
	
			const userExists = await User.findOne({ phone });
			if (!userExists) {
				return res.status(404).json({ message: "User not found" });
			}
	

			if (!userExists.password) {
				return res.status(400).json({ message: "Password not set", userId: userExists._id });
			}
	
			const isPasswordMatch = await bcrypt.compare(password, userExists.password);
			if (!isPasswordMatch) {
				return res.status(400).json({ message: "Incorrect password" });
			}
	
			if (userExists.role !== role) {
				return res.status(400).json({ message: `User role mismatch: expected ${userExists.role}` });
			}
	
			const token = generateToken(userExists._id, userExists.role);
			return res.status(200).json({ message: "Login successful", token, userName: userExists.name });
	
		} catch (error) {
			console.error(error);
			return res.status(500).json({ message: "Server error" });
		}
	},


	create_password: async (req, res) => {
		try {
			await body('password')
				.notEmpty().withMessage('Password is required')
				.isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
				.run(req);
	
			await body('userId')
				.notEmpty().withMessage('User ID is required')
				.isMongoId().withMessage('Invalid User ID')
				.run(req);
	
			const errors = validationResult(req);
			if (!errors.isEmpty()) {
				return res.status(400).json({ errors: errors.array() });
			}
	
			const { password, userId } = req.body;
	
			
			const user = await User.findById(userId);
			if (!user) {
				return res.status(404).json({ message: 'User not found' });
			}
	
			const salt = await bcrypt.genSalt(10);
			const hashedPassword = await bcrypt.hash(password, salt);
			user.password = hashedPassword;
			await user.save();

			const token = jwt.sign(
				{ id: user._id }, 
				process.env.JWT_SECRET, 
				{ expiresIn: '60d' } 
			);
	
			console.log("user.password", user.password);
			return res.status(200).json({ message: 'Password created successfully', token });
		} catch (error) {
			console.error('Error in create_password:', error);
			return res.status(500).json({ message: 'Server error' });
		}
	},


	forget_password: async (req, res) => {
		
		await body('email')
			.notEmpty().withMessage('Email is required')
			.isEmail().withMessage('Invalid email format') 
			.run(req);
	
		
		const errors = validationResult(req);
		if (!errors.isEmpty()) {
			return res.status(400).json({ errors: errors.array() });
		}
	
		const user = await User.findOne({ email: req.body.email });
		if (user) {
			// Generate a random 4-digit OTP
			///user.otp = Math.floor(1000 + Math.random() * 9000); 
			user.otp = 1234;
			user.otp_status = 'Sent';
			await user.save();
	
			const mailSent = await sendMail(user.email, user.otp);
			if (!mailSent) {
				req.flash("error", "Error while sending mail, please try again later.");
				return res.status(500).json({ msg: 'Error while sending OTP email' });
			}
	
			return res.status(200).json({ msg: 'OTP sent to your email address, please check' });
		} else {
			return res.status(400).json({ msg: 'User not found' });
		}
	},

	reset_password: async (req, res) => {
		await body('email')
			.optional()
			.isEmail().withMessage('Valid email is required')
			.run(req);

		await body('phone')
			.optional()
			.matches(/^[6-9]\d{9}$/).withMessage('Phone Number must be a valid 10-digit Indian number starting with 6-9')
			.run(req);

		await body('password')
			.notEmpty().withMessage('Password is required')
			.isLength({ min: 6 }).withMessage('Password must be at least 6 characters long')
			.run(req);
		await body().custom((value, { req }) => {
			if (!req.body.email && !req.body.phone) {
				throw new Error('At least one of email or phone is required');
			}
			return true;
		}).run(req)

		
		const errors = validationResult(req);

		if (!errors.isEmpty()) {
			return res.status(400).json({ errors: errors.array() });
		}
		const user = await User.findOne({ $or: [{ email: req.body.email }, { phone: req.body.phone }] });
		if (!user) {
			return res.status(400).json({ msg: 'User not found' });
		}
		if (req.body.otp == user.otp) {
			user.password = req.body.password;
			user.otp = '';
			await user.save();
			return res.status(200).json({ msg: 'Password updated' });
		} else {
			return res.status(400).json({ msg: 'Invalid Otp' });
		}
	},






	verify_otp: async (req, res) => {
		await body('otp')
            .notEmpty().withMessage('OTP is required')
            .isInt({ min: 1000, max: 9999 }).withMessage('OTP must be a 4-digit number')
            .run(req);
    
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({ errors: errors.array() });
        }
    
		const user = await User.findById(req.user.id);
    if (!user) {
        return res.status(404).json({ error: 'User not found' });
    }

        if (user.otp !== req.body.otp) {
            return res.status(400).json({ error: 'Invalid OTP' });
        }
        user.otp = '';
        user.otp_status = 'Verified';
        await user.save();
    
        return res.status(200).json({ message: "OTP Verified" });
    },

    resend_otp: async (req, res) => {
        const user = await User.findById(req.user.id);
        if (!user) {
            return res.status(400).json({ error: 'User not found' });
        }
        
        const otp = 1234; 
        user.otp = otp;
        user.otp_status = 'Sent';
        await user.save();
    
        return res.status(200).json({ message: "OTP Sent", otp });
    },



	profile: async (req, res) => {
		try {
		
			const user = await User.findById(req.user.id)
				.select('-otp -password -isAdmin') 
				// .populate('services'); 
	
			if (!user) {
				return res.status(404).json({ message: 'User not found' });
			}
	
			
			user.photo = user.photo_path;
	
			
			return res.status(200).json({ user });
		} catch (error) {
			console.error('Error fetching profile:', error);
			return res.status(500).json({ message: 'Internal server error' });
		}
	},

	update_profile: async (req, res) => {
		await body('name')
			.notEmpty().withMessage('Name is required')
			// .matches(/^[A-Za-z][A-Za-z\s]*$/).withMessage('Name must start with a letter and contain only letters and spaces').bail()
			.isLength({ min: 4 }).withMessage('Name must be at least 4 characters long')
			.run(req);

		await body('email')
			.isEmail().withMessage('Valid email is required')
			.run(req);

		await body('phone')
			.notEmpty().withMessage('Phone Number is required')
			.matches(/^[6-9]\d{9}$/).withMessage('Phone Number must be a valid 10-digit Indian number starting with 6-9')
			.run(req);

		await body('gender')
			.isIn(['Male', 'Female', 'Other']).withMessage('Gender must be Male, Female, or Other')
			.run(req);

		await body('address')
			.notEmpty().withMessage('Address is required')
			.run(req);

		// Collect validation errors
		const errors = validationResult(req);

		if (!errors.isEmpty()) {
			return res.status(400).json({ errors: errors.array() });
		}
		const user = await User.findById(req.user.id);
		var photo = user.photo;
		if (req.files) {
			AWS.config.update({
				accessKeyId: process.env.AWS_ACCESS_KEY_ID, // Access key ID
				secretAccesskey: process.env.AWS_SECRET_ACCESS_KEY, // Secret access key
				region: process.env.AWS_REGION //Region
			});
			const s3 = new AWS.S3();
			if (req.files.photo) {
				var params = {
					Bucket: 'ezewin',
					Key: photo,
				}
				s3.deleteObject(params, function (err, data) {
					// deleted
				});
				var str = req.files.photo.mimetype;
				var extension = str.substring(str.indexOf("/") + 1);
				profile_pic = UniqueString() + "." + extension;
				// Binary data base64
				var fileContent = Buffer.from(req.files.photo.data, 'binary');
				// Uploading files to the bucket
				var params = {
					Bucket: 'ezewin',
					Key: profile_pic,
					Body: fileContent,
					ContentType: str
				};
				await s3.upload(params, function (err, data) {
					if (err) {
						throw err;
					}
				});
				photo = profile_pic;
			}
		}
		const userId = user._id;
		const userExists = await User.findOne({
			$or: [
				{ email: req.body.email, _id: { $ne: userId } },
				{ phone: req.body.phone, _id: { $ne: userId } }
			]
		});

		if (userExists) {
			return res.status(400).json({ message: 'Email or Phone Number is already registered by another user' });
		}
		const result = await User.findByIdAndUpdate(user._id, {
			name: req.body.name,
			email: req.body.email,
			phone: req.body.phone,
			gender: req.body.gender,
			address: req.body.address,
			photo: photo,
		});

		return res.status(200).json({ message: "Profile Updated" });

	},


	// change_role: async (req, res) => {
	// 	await body('role')
	// 		.notEmpty().withMessage('Role is required').bail()
	// 		.isIn(['user', 'service_provider']).withMessage('Role must be user, service_provider')
	// 		.run(req);

	// 	// Collect validation errors
	// 	const errors = validationResult(req);

	// 	if (!errors.isEmpty()) {
	// 		return res.status(400).json({ errors: errors.array() });
	// 	}

	// 	const user = await User.findById(req.user.id);
	// 	user.role = req.body.role;
	// 	await user.save();
	// 	return res.status(200).json({ 'message': 'User Role changed' });
	// },

   switchProfile : async (req, res) => {
		try {
			const user = await User.findById(req.user._id);
			if (!user) return res.status(404).json({ message: "User not found" });
	
			user.activeRole = user.activeRole === "user" ? "service_provider" : "user";
			await user.save();
	
			return res.status(200).json({
				message: `Profile switched to ${user.activeRole} successfully.`,
				activeRole: user.activeRole
			});
		} catch (error) {
			return res.status(500).json({ message: "An error occurred while switching profiles", error });
		}
	},
	
	
	getUserDashboard : async (req, res) => {
		try {
			
			res.status(200).json({ message: "User Dashboard Data" });
		} catch (error) {
			res.status(500).json({ message: "An error occurred while fetching user dashboard data", error });
		}
	},
	
	
	getServiceProviderDashboard: async (req, res) => {
		try {
			
			res.status(200).json({ message: "Service Provider Dashboard Data" });
		} catch (error) {
			res.status(500).json({ message: "An error occurred while fetching service provider dashboard data", error });
		}
	},

	logout: async (req, res) => {
		
		res.send(200, 'Log out from your local by deleting token');
	},

	
	
};