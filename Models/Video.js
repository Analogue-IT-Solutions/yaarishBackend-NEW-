
const { Schema, model } = require('mongoose');
const Question = require('../Models/Question.js');

const VideoSchema = new Schema({
    name: {
        type: String,
        required: true
    },
    video: {
        type: String,
        required: true
    },
    status: {
        type: String,
        required: true,
        default: 'Unused'
    },
}, {
    timestamps: true
});


VideoSchema.virtual("video_path").get(function () {
  return `https://ezewin.s3.ap-south-1.amazonaws.com/${this.video} `;
});

VideoSchema.methods.populateQuestionCount = async function () {
    this.questionCount = await Question.countDocuments({ video: this.video });
    return this;
};

// Virtual field to populate associated questions
VideoSchema.virtual('questions', {
    ref: 'Question',
    localField: 'video',
    foreignField: 'video'
});

const Video = model('Video', VideoSchema)
module.exports = Video

