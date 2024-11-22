const { uploadFile, deleteFile } = require("../../middleWares/authMiddleWare.js");
const image = require("../../models/imageModel.js");
const user = require("../../models/userModel.js");

module.exports = {
    uploadPictures: async (req, res) => {
        try {
            const images = req.files ? req.files.images : null;
            if (!images) return res.status(400).json({ message: "Pic is required" });

            const picturePicturePath = await uploadFile(images, "test-bucket-jonnas", "ropy");
            if(!picturePicturePath) {
                return res.status(400).json({ msg: "Invalid picture while uploading" });
            }

            const imageExists = await image.create({ imageUrl: picturePicturePath });
            return res.status(200).json({ message: "image uploaded successfully", imageExists });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    },

    getPictures: async (req, res) => {
        try {
            const imageExists = await image.find();
            return res.status(200).json({ imageExists });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    },
    
    updatePicture: async (req, res) => {
        try {
            const imagePicId = req.params.id;
            const images = req.files ? req.files.images : null;
            const imageExists = await image.findById(imagePicId);
            await deleteFile(imageExists.imageUrl, "test-bucket-jonnas", "ropy");
            const picPath = await uploadFile(images, "test-bucket-jonnas", "ropy");
            imageExists.imageUrl = picPath;
            await imageExists.save();
            return res.status(200).json({ msg: "File updated successfully" });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    },
    deletePicture: async (req, res) => {
        try {
            const imagePicId = req.params.id;
            const imageExists = await image.findById(imagePicId);
            await deleteFile(imageExists.imageUrl, "test-bucket-jonnas", "ropy");
            await image.findByIdAndDelete(imagePicId);
            return res.status(200).json({ msg: "File deleted successfully" });
        } catch (error) {
            console.log(error);
            return res.status(500).json({ message: "Internal server error" });
        }
    },
}