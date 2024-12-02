const User = require('../../Models/userModel');
const Country = require('../../Models/Country');
const { generateToken, isAuthenticated, isAdmin, isUnAuthenticated, validPhoneNumber, isValidPassword, validEmail } = require('../../middleware/authMiddleware');
const { body, validationResult } = require('express-validator');
const termsAndConditions = require('../../Models/settings');
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require('uuid');
const { uploadFile, deleteFile } = require("../../middleware/awsMiddleware.js");
const { sendOTP } = require('../../middleware/smsotp.js');

// const { body } = require('express-validator');
const mongoose = require('mongoose');
const AWS = require('aws-sdk');

// var serviceAccount = require('../fcm2.json');
const bcrypt = require("bcryptjs");

AWS.config.update({
	accessKeyId: process.env.AWS_ACCESS_KEY_ID,
	secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
	region: process.env.AWS_REGION
});
const s3 = new AWS.S3();

let otpstore = [];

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
	
			const { role, name, email, phone, country_id, fcm_tokens, icon } = req.body;
			const userExists = await User.findOne({ $or: [{ email }, { phone }] });
	
			if (userExists) {
				// Check if the existing user has a different role
				if (userExists.role !== 'service_provider' && role === 'service_provider') {
					// Update the user role to service_provider
					userExists.role = role;
					userExists.fcm_tokens = fcm_tokens || userExists.fcm_tokens;
	
					await userExists.save();
	
					const token = generateToken(userExists._id);
	
					return res.status(200).json({
						message: "Service provider registered successfully",
						token,
						userId: userExists._id,
						country_id: userExists.country_id,
						fcm_tokens: userExists.fcm_tokens
					});
				} else {
					return res.status(400).json({ message: "User already registered" });
				}
			} else {
				// Proceed with the registration of a new user
				const otp = await sendOTP(phone);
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
					fcm_tokens,
				});
	
				const token = generateToken(newUser._id);
				newUser.authToken = token;
	
				return res.status(200).json({
					message: "Registration Successful",
					token,
					userId: newUser._id,
					country_id: newUser.country_id,
					fcm_tokens
				});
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
				
						// Check if the existing user has a different role
						if (userExists.role !== 'service_provider' && role === 'service_provider') {
							// Update the user role to service_provider
							userExists.role = role;
							await userExists.save();
						}

						const otp = await sendOTP(phone);
						userExists.otp = otp;
						userExists.otp_status = 'Pending';
						await userExists.save();


						return res.status(200).json({
							message: "OTP sent successfully",
							userName: userExists.name,
							userId: userExists._id,
						});
					} catch (error) {
						console.error('Error during login:', error.message);
						return res.status(500).json({ message: "Server error", error: error.message });
					}
				},
					verify_login_otp: async (req, res) => {
						try {
							const { otp, phone } = req.body;
							console.log(otp, phone);


							const user = await User.findOne({ phone });

							if (!user) {
								return res.status(404).json({ message: "User not found" });
							}

							if (user.otp !== otp) {
								return res.status(400).json({ message: "Invalid OTP" });
							}
							const userName = user.name



							const token = generateToken(user._id, user.role);
							user.authToken = token;


							return res.status(200).json({ message: "Login successful", token, userName });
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

								const userName = user.name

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
								return res.status(200).json({ message: 'Password created successfully', token, userName })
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

											await body('otp')
												.notEmpty().withMessage('OTP is required')
												.run(req);

											const errors = validationResult(req);
											if (!errors.isEmpty()) {
												return res.status(400).json({ errors: errors.array() });
											}


											if (!req.headers.authorization) {
												return res.status(401).json({ error: 'Authorization header missing' });
											}

											const token = req.headers.authorization.split(' ')[1];
											const decoded = jwt.verify(token, process.env.JWT_SECRET);
											const userId = decoded.id;

											if (!mongoose.Types.ObjectId.isValid(userId)) {
												return res.status(400).json({ error: 'Invalid user ID' });
											}


											const user = await User.findById(userId);
											if (!user) {
												return res.status(404).json({ error: 'User not found' });
											}
											const otp = user.otp;

											if (!otp) {
												return res.status(400).json({ error: 'OTP not found' });
											}
											if (otp !== req.body.otp) {
												return res.status(400).json({ error: 'Invalid OTP' });
											}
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
												const { phone } = req.body;
												const user = await User.findOne({ phone });
												if (!user) {
													return res.status(404).json({ message: "User not found" });
												}
												const otp = await sendOTP(phone);
												user.otp = otp;
												user.otp_status = 'Sent';
												await user.save();
												return res.status(200).json({ message: "OTP Sent" });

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


													const user = await User.findById(userId)
														.select('-otp -password -isAdmin')
														.populate('country_id', 'name');

													if (!user) {
														return res.status(404).json({ message: 'User not found' });
													}
													if (user.country_id) {

														user.country = `${user.country_id.name} (ID: ${user.country_id._id})`;
													} else {
														user.country = null;
													}


													return res.status(200).json({ user });

												} catch (error) {
													console.error('Error fetching profile:', error);
													return res.status(500).json({ message: 'Internal server error' });
												}
											},

												update_profile: async (req, res) => {
													try {
														const token = req.headers.authorization.split(' ')[1];
														const decoded = jwt.verify(token, process.env.JWT_SECRET);
														const userId = decoded.id;
														const { name } = req.body;
														const photo = req.files ? req.files.photo : null;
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
														if (photo) {
															// const extension = userPhoto.name.split('.').pop().toLowerCase();
															// const allowedExtensions = ['jpg', 'jpeg', 'png', 'gif'];


															// if (!allowedExtensions.includes(extension)) {
															// 	return res.status(400).json({
															// 		status: 'fail',
															// 		message: 'Invalid file type. Only JPG, JPEG, PNG, and GIF are allowed.',
															// 	});
															// }
															if (user.photo) {
																await deleteFile(user.photo, "test-bucket-jonnas", "profilePictures");
															}
															const picturePicturePath = await uploadFile(photo, "test-bucket-jonnas", "profilePictures");
															user.photo = picturePicturePath;
														}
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
																	try {
																		const userId = req.session.user._id;
																		if (!userId) {
																			return res.status(400).json({ message: "Invalid user Id" });
																		}
																		const userExists = await User.findById(userId);
																		if (!userExists) {
																			return res.status(400).json({ message: "Invalid user details" });
																		}
																		userExists.authToken = null;
																		await userExists.save();
																		return res.status(200).json({ message: "Logout successfully" });
																	} catch (error) {
																		console.log(error);
																		return res.status(500).json({ message: "Internal server error" });
																	}
																},
																	getTermsAndConditions: async (req, res) => {
																		try {
																			const terms = await termsAndConditions.findOne();
																			return res.status(200).json(terms);
																		} catch (error) {
																			console.error("Error fetching terms and conditions:", error);
																			return res.status(500).json({ message: "Internal Server Error" });
																		}
																	}

		};