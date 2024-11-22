const User = require('../../Models/userModel');
const Country = require('../../Models/Country');
const { generateToken, isAuthenticated, isAdmin, isUnAuthenticated, validPhoneNumber, isValidPassword, validEmail } = require('../../middleware/authMiddleware');
const { body, validationResult } = require('express-validator');
const termsAndConditions = require('../../Models/settings');
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require('uuid');
const sendotp = require('../../middleware/smsotp');

// const { body } = require('express-validator');
const mongoose = require('mongoose');
const AWS = require('aws-sdk');
const { initializeFirebase, createFCMPayload } = require('../../utilis/fcmService');
// var serviceAccount = require('../fcm2.json');
const bcrypt = require("bcryptjs");

let otpstore = [];

AWS.config.update({
	accessKeyId: process.env.AWS_ACCESS_KEY_ID,
	secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
	region: process.env.AWS_REGION
});
const s3 = new AWS.S3();


module.exports = {

	get_country: async (req, res) => {
		try {
			const countries = await Country.find({ status: 'Active' }).select(['name', 'icon', 'code']);
			if (!countries || countries.length === 0) {
				return res.status(400).json({ error: 'No Country Found' });
			}
			for (const country of countries) {
				country.icon = country.icon_path;
			}
			return res.status(200).json({ countries: countries });
		} catch (error) {
			console.error('Error fetching countries:', error.message);
			return res.status(500).json({ error: 'Internal Server Error' });
		}
	},
	register: async (req, res) => {
		try {
			// Validation steps
			await body('name')
				.notEmpty().withMessage('Name is required')
				.isLength({ min: 4 }).withMessage('Name must be at least 4 characters long')
				.run(req);

			await body('email')
				.notEmpty().withMessage('Email is required')
				.isEmail().withMessage('Valid email is required')
				.run(req);

			await body('phone')
				.notEmpty().withMessage('Phone Number is required')
				.matches(/^[6-9]\d{9}$/).withMessage('Phone Number must be a valid 10-digit Indian number starting with 6-9')
				.run(req);

			await body('role')
				.notEmpty().withMessage('Role is required')
				.isIn(['user', 'service_provider', 'admin']).withMessage('Role must be user, service_provider, or admin')
				.run(req);

			await body('country_id')
				.optional({ checkFalsy: true })
				.custom(async (value, { req }) => {
					if (value && !mongoose.isValidObjectId(value)) {
						throw new Error('Invalid Country Id format');
					}

					const country = await Country.findById(value);
					if (value && !country) {
						throw new Error('The specified Country Id does not exist');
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

			const mailSent = await sendotp.sendOTP(phone);
			otpstore.push({ phone, mailSent, time: new Date().getTime() });
			console.log("otpstore", otpstore);

			if (!userExists) {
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
					activeRole,
					fcm_tokens: fcm_token ? [fcm_token] : [],
				});


				const token = generateToken(newUser._id);

				return res.status(200).json({
					message: "Registration Successful",
					token,
					userId: newUser._id,
					activeRole,
					country_id: newUser.country_id,
				});
			} else {
				return res.status(400).json({ message: "User already registered" });
			}
		} catch (error) {
			return res.status(500).json({ message: "Internal Server Error", error: error.message });
		}
	},


	proof_verification: async (req, res) => {
		try {

			const token = req.headers.authorization.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			const userId = decoded.id;

			const { aadhar_no, passport_no, drivers_license_no } = req.body;


			const user = await User.findById(userId);
			if (!user) {
				return res.status(404).json({ message: "User not found" });
			}


			if (aadhar_no) user.aadhar_no = aadhar_no;
			if (passport_no) user.passport_no = passport_no;
			if (drivers_license_no) user.drivers_license_no = drivers_license_no;


			const updatedUser = await user.save();

			return res.status(200).json({
				message: "Proof verification details updated successfully",
				user: updatedUser
			});
		} catch (error) {
			console.error("Error in updateProofVerification:", error.message);
			return res.status(500).json({ message: "Server error", error: error.message });
		}
	},


	login: async (req, res) => {
		try {
			const { phone, role } = req.body;
			const errors = [];


			if (!['user', 'service_provider', 'admin'].includes(role)) {
				errors.push({ msg: 'Role should be assigned' });
			}


			const phoneRegex = /^[6-9]\d{9}$/;
			if (!phone || !phoneRegex.test(phone)) {
				errors.push({ msg: 'Phone Number must be a valid 10-digit Indian number starting with 6-9' });
			}


			if (errors.length > 0) {
				return res.status(400).json({ errors });
			}


			const userExists = await User.findOne({ phone });
			if (!userExists) {
				return res.status(404).json({ message: "User not found" });
			}

			const otp = '1234';
			userExists.otp = otp;
			userExists.otp_status = 'Pending';
			await userExists.save();


			const token = generateToken(userExists._id, userExists.role);

			return res.status(200).json({
				message: "OTP sent successfully",
				otp,
				token,
				userName: userExists.name,
				userId: userExists._id,
			});
		} catch (error) {
			console.error('Error during login:', error.message);
			return res.status(500).json({ message: "Server error", error: error.message });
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

			//console.log("user.password", user.password);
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
		try {
			// Validate input
			await body('otp')
				.notEmpty().withMessage('OTP is required')
				.run(req);

			const errors = validationResult(req);
			if (!errors.isEmpty()) {
				return res.status(400).json({ errors: errors.array() });
			}
			if (req.body.otp.length !== 6) {
				return res.status(400).json({ error: 'OTP must be 6 digits' });
			}
			// Extract and verify token
			if (!req.headers.authorization) {
				return res.status(401).json({ error: 'Authorization header missing' });
			}

			const token = req.headers.authorization.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			const userId = decoded.id;

			if (!mongoose.Types.ObjectId.isValid(userId)) {
				return res.status(400).json({ error: 'Invalid user ID' });
			}

			// Fetch user
			const user = await User.findById(userId);
			if (!user) {
				return res.status(404).json({ error: 'User not found' });
			}

			// Verify OTP
			const otpRecord = otpstore.find(otp => otp.phone == user.phone);
			console.log("otpRecord", otpRecord);
			if (!otpRecord) {
				return res.status(400).json({ error: 'Invalid OTP' });
			}

			if (otpRecord.mailSent !== req.body.otp) {
				return res.status(400).json({ error: 'Invalid OTP' });
			}

			if (new Date().getTime() - otpRecord.time > 600000) { // 10 minutes
				return res.status(400).json({ error: 'OTP Expired' });
			}

			// Mark OTP as verified
			user.otp = '';
			user.otp_status = 'Verified';
			await user.save();

			return res.status(200).json({
				message: "OTP Verified",
				userName: user.name,
			});
		} catch (error) {
			return res.status(500).json({ error: 'Server error', message: error.message });
		}
	},
	resend_otp: async (req, res) => {
		try {

			const token = req.headers.authorization.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			const userId = decoded.id;

			const user = await User.findById(userId);
			if (!user) {
				return res.status(404).json({ error: 'User not found' });
			}

			const otp = 1234;
			user.otp = otp;
			user.otp_status = 'Sent';
			await user.save();

			return res.status(200).json({ message: "OTP Sent", otp });
		} catch (error) {
			console.error('Error resending OTP:', error.message);
			return res.status(500).json({ error: 'Server error', message: error.message });
		}
	},




	profile: async (req, res) => {
		try {
			const token = req.headers.authorization.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			const userId = decoded.id;

			// Fetch user by ID excluding sensitive fields
			const user = await User.findById(userId)
				.select('-otp -password -isAdmin');

			// Handle case if user not found
			if (!user) {
				return res.status(404).json({ message: 'User not found' });
			}

			// If the photo exists, include it in the response
			if (user.photo_path) {
				user.photo = user.photo_path; // Add photo_path or URL to the response
			} else {
				user.photo = null; // If there's no photo, return null
			}

			// Return the user data, including photo
			return res.status(200).json({ user });

		} catch (error) {
			console.error('Error fetching profile:', error);
			return res.status(500).json({ message: 'Internal server error' });
		}
	}
	,




	update_profile: async (req, res) => {
		try {

			const token = req.headers.authorization.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			const userId = decoded.id;


			const { name } = req.body;
			const userPhoto = req.files?.photoFile;


			if (!userId) {
				return res.status(400).json({ status: 'fail', message: 'User ID is missing in the request parameters!' });
			}


			const user = await User.findById(userId);
			if (!user) {
				return res.status(404).json({ status: 'fail', message: 'User not found!' });
			}


			if (name) {
				user.name = name;
			}

			let filename = user.photo || 'C:\Users\Dhaks\Downloads\yaarishhh.png';


			if (userPhoto) {
				const extension = userPhoto.name.split('.').pop().toLowerCase();
				const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];


				if (!allowedExtensions.includes(extension)) {
					return res.status(400).json({
						status: 'fail',
						message: 'Invalid file type. Only JPG, JPEG, PNG, and GIF are allowed.',
					});
				}


				filename = `${Date.now()}.${extension}`;


				const uploadParams = {
					Bucket: "test-bucket-jonnas",
					Key: `profile_pics/${filename}`,
					Body: userPhoto.data,
					ContentType: userPhoto.mimetype,
				};


				if (user.photo && user.photo !== 'default.jpg') {
					const deleteParams = {
						Bucket: "test-bucket-jonnas",
						Key: `profile_pics/${user.photo}`,
					};
					await s3.deleteObject(deleteParams).promise();
				}


				await s3.upload(uploadParams).promise();
			}


			user.photo = filename;


			await user.save();

			return res.status(200).json({
				status: 'success',
				message: 'Profile updated successfully!',
				user,
			});
		} catch (error) {
			console.error('Error updating profile:', error);
			return res.status(500).json({
				status: 'error',
				message: 'Internal server error',
				error: error.message,
			});
		}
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

	switchProfile: async (req, res) => {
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


	getUserDashboard: async (req, res) => {
		try {

			return res.status(200).json({ message: "User Dashboard Data" });
		} catch (error) {
			return res.status(500).json({ message: "An error occurred while fetching user dashboard data", error });
		}
	},


	getServiceProviderDashboard: async (req, res) => {
		try {

			return res.status(200).json({ message: "Service Provider Dashboard Data" });
		} catch (error) {
			return res.status(500).json({ message: "An error occurred while fetching service provider dashboard data", error });
		}
	},

	logout: async (req, res) => {

		return res.send(200, 'Log out from your local by deleting token');
	},
	getTermsAndConditions: async (req, res) => {
		try {
			const token = req.headers.authorization.split(' ')[1];
			const decoded = jwt.verify(token, process.env.JWT_SECRET);
			const userId = decoded.id;
			const user = await User.findById(userId);
			if (!user) {
				return res.status(404).json({ message: "User not found" });
			}
			const terms = await termsAndConditions.findOne();
			const data = {}
			if (user.role === 'service_provider') {
				data.serviceProviderPrivacyPolicy = terms.serviceProviderPrivacyPolicy;
				data.serviceProviderRefundPolicy = terms.serviceProviderRefundPolicy;
				data.serviceProviderTermsAndConditions = terms.serviceProviderTermsAndConditions;
				data.serviceProviderAboutUs = terms.serviceProviderAboutUs;
				data.phone = terms.phone;
				data.email = terms.email;
				data.initialAmount = terms.initialAmount;
			}
			if (user.role === 'user') {
				data.userPrivacyPolicy = terms.userPrivacyPolicy;
				data.userRefundPolicy = terms.userRefundPolicy;
				data.userTermsAndConditions = terms.userTermsAndConditions;
				data.userAboutUs = terms.userAboutUs;
				data.phone = terms.phone;
				data.email = terms.email;
				data.initialAmount = terms.initialAmount;
			}
			return res.status(200).json(data);
		} catch (error) {
			console.error("Error fetching terms and conditions:", error);
			return res.status(500).json({ message: "Internal Server Error" });
		}
	}

};