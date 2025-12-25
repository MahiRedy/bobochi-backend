const express = require("express");
const { google, register, login, getUserById } = require("../controller/user.controller.js");

const router = express.Router();

router.post("/auth/google", google);
router.post("/auth/register", register);
router.post("/auth/login", login);
router.get("/get/:id", getUserById);

const userRouter = router;
module.exports = userRouter;
