const Setting = require("../../Models/Setting.js");
const Video = require("../../Models/Video.js");
const Contest = require("../../Models/Contest.js");
const AWS = require('aws-sdk');
const { UniqueString, UniqueNumber, UniqueStringId,UniqueNumberId,
        UniqueOTP,UniqueCharOTP,HEXColor,uuid } = require('unique-string-generator');

module.exports = {
	index : async (req, res) => {
		const setting = await Setting.findOne().skip(0);
		const videos = await Video.find({status:'Unused'});
		for (let video of videos) {
            await video.populateQuestionCount();
        }
		res.render('admin/video/index',{videos,setting});
	},
	by_status : async (req, res) => {
		const setting = await Setting.findOne().skip(0);
		const videos = await Video.find({status:req.params.status});
		for (let video of videos) {
            await video.populateQuestionCount();
        }
		res.render('admin/video/index',{videos,setting});
	},
	archived_videos : async (req, res) => {
		const setting = await Setting.findOne().skip(0);
		const contests = await Contest.find({ status: { $in: ['Completed', 'Opened'] } }).populate('question');
		res.render('admin/video/archived_videos',{contests,setting});
	},

	show : async (req, res) => {
		const video = await Video.findById(req.params.id).populate('questions');
		const setting = await Setting.findOne().skip(0);
		const questions = await Video.find();
		res.render('admin/video/show',{video,questions,setting});	
	},

	store : async (req, res) => {
		const str = req.files.file.mimetype;
		const extension = str.substring(str.indexOf("/") + 1);
		const filename = UniqueString() + "." + extension;
		const {name} = req.body;
		const video = new Video({
			name:name,
			video:filename,
		});
		const result = await video.save();

		AWS.config.update({
	        accessKeyId: process.env.AWS_ACCESS_KEY_ID, // Access key ID
	        secretAccesskey: process.env.AWS_SECRET_ACCESS_KEY, // Secret access key
	        region: process.env.AWS_REGION //Region
	    });
	    const s3 = new AWS.S3();

	    // Binary data base64
	    const fileContent  = Buffer.from(req.files.file.data, 'binary');
	    // Setting up S3 upload parameters
	    const params = {
	        Bucket: 'ezewin',
	        Key: filename, // File name you want to save as in S3
	        Body: fileContent,
	        ContentType: str
	    };
		// Uploading files to the bucket
	    await s3.upload(params, function(err, data) {
	        if (err) {
	            throw err;
	        }
	    });

		req.session.sessionFlash = {
			type: 'success',
			message: 'Video Added successfully !'
		}
		res.redirect('/admin/video');
	},

	update : async (req, res) => {
		const video = await Video.findById(req.body.id);
		var filename = video.video;
		if(req.files){
			AWS.config.update({
		        accessKeyId: process.env.AWS_ACCESS_KEY_ID, // Access key ID
		        secretAccesskey: process.env.AWS_SECRET_ACCESS_KEY, // Secret access key
		        region: process.env.AWS_REGION //Region
		    });
		    const s3 = new AWS.S3();
		    const params = {
		        Bucket: 'ezewin',
		        Key: filename,
		    };
		    s3.deleteObject(params, function(err, data) {
			  if (err) console.log(err, err.stack);  // error
			  else     console.log();                 // deleted
			});

			const str = req.files.file.mimetype;
			const extension = str.substring(str.indexOf("/") + 1);
			//filename = UniqueString() + "." + extension;
			// Binary data base64
		    const fileContent  = Buffer.from(req.files.file.data, 'binary');
			// Uploading files to the bucket
			const uploadparams = {
		        Bucket: 'ezewin',
		        Key: filename,
		        Body: fileContent,
		        ContentType: str
		    };
		    await s3.upload(uploadparams, function(err, data) {
		        if (err) {
		            throw err;
		        }
		    });
		}
		
		const {name} = req.body
		const result = await Video.findByIdAndUpdate(req.body.id,{
			name:name,
			video:filename,
		});

		req.session.sessionFlash = {
			type: 'success',
			message: 'Video updated successfully !'
		}
		res.redirect('/admin/video');
	},

	delete : async (req, res) => {
		const video = await Video.findByIdAndDelete(req.body.id);
		AWS.config.update({
	        accessKeyId: process.env.AWS_ACCESS_KEY_ID, // Access key ID
	        secretAccesskey: process.env.AWS_SECRET_ACCESS_KEY, // Secret access key
	        region: process.env.AWS_REGION //Region
		});
		const s3 = new AWS.S3();
		const params = {
		    Bucket: 'ezewin',
		    Key: video.video,
		};
		s3.deleteObject(params, function(err, data) {
			if (err) console.log(err, err.stack);  // error
			  else     console.log();                 // deleted
		});
		res.send('Video Deleted');
	},


}