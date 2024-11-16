const mongoose = require('mongoose');
const { Schema, model } = mongoose;

const ServiceRequestSchema = new Schema(
  {
    date: {
      type: Date,
      required: true
    },
    time: {
      type: String, 
      required: true
    },
    workType: {
      type: String,
      required: true
    },
    location: {
      type: String,
      required: true
    },
    status: {
      type: String,
      default: 'pending'
    },
    serviceProviderId: {
      type: Schema.Types.ObjectId,
      ref: 'ServiceProvider',
      allowNull: true
    },
    icon: {
      type: String,
      required: true
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true }
  }
);


ServiceRequestSchema.virtual("icon_path").get(function () {
  return `https://test-bucket-jonnas.s3.ap-south-1.amazonaws.com/${this.icon}`;
});

const ServiceRequest = model('ServiceRequest', ServiceRequestSchema);
module.exports = ServiceRequest;
