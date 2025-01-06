const beatTheBoxRouter = require("express").Router();

const authController = require("../Controllers/beatTheBox/authController");

beatTheBoxRouter.post("/login", authController.login);

module.exports = beatTheBoxRouter;

//
