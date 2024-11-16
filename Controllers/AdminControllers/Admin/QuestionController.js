const Question = require("../../Models/Question.js");
const Setting = require("../../Models/Setting.js");
const Video = require("../../Models/Video.js");
const AWS = require('aws-sdk');
const { UniqueString, UniqueNumber, UniqueStringId,UniqueNumberId,
        UniqueOTP,UniqueCharOTP,HEXColor,uuid } = require('unique-string-generator');

module.exports = {
	index : async (req, res) => {
		const setting = await Setting.findOne().skip(0);
		const questions = await Question.find({status:'Unused'});
		const videos = await Video.find({status:'Unused'});
		res.render('admin/question/index',{questions,videos,setting});
	},
	
	by_status : async (req, res) => {
		const setting = await Setting.findOne().skip(0);
		const questions = await Question.find({status:req.params.status});
		const videos = await Video.find({status:'Unused'});
		res.render('admin/question/index',{questions,videos,setting});
	},

	show : async (req, res) => {
		const question = await Question.findById(1);
		res.render('admin/question/show',{question});	
	},

	store : async (req, res) => {
		const {name,option_A,option_B,option_C,option_D,answer,file} = req.body;
		const question = new Question({
			name:name,
			option_A:option_A,
			option_B:option_B,
			option_C:option_C,
			option_D:option_D,
			answer:answer,
			video:file,
		});
		const result = await question.save();
		req.session.sessionFlash = {
			type: 'success',
			message: 'Question Added successfully !'
		}
		res.redirect('/admin/question');
	},

	update : async (req, res) => {
		const question = await Question.findById(req.body.id);
		
		const {name,option_A,option_B,option_C,option_D,answer,file} = req.body
		const result = await Question.findByIdAndUpdate(req.body.id,{
			name:name,
			option_A:option_A,
			option_B:option_B,
			option_C:option_C,
			option_D:option_D,
			answer:answer,
			video:file,
		});

		req.session.sessionFlash = {
			type: 'success',
			message: 'Question updated successfully !'
		}
		res.redirect('/admin/question');
	},

	delete : async (req, res) => {
		const question = await Question.findByIdAndDelete(req.body.id);
		AWS.config.update({
	        accessKeyId: process.env.AWS_ACCESS_KEY_ID, // Access key ID
	        secretAccesskey: process.env.AWS_SECRET_ACCESS_KEY, // Secret access key
	        region: process.env.AWS_REGION //Region
		});
		const s3 = new AWS.S3();
		const params = {
		    Bucket: 'ezewin',
		    Key: question.video,
		};
		s3.deleteObject(params, function(err, data) {
			if (err) console.log(err, err.stack);  // error
			  else     console.log();                 // deleted
		});
		res.send('Question Deleted');
	},


}