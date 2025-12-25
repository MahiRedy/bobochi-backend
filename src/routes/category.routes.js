const express = require("express");
const { getAllCategory } = require("../controller/category.controller.js");

const router = express.Router();

router.get("/all", getAllCategory);

const categoryRouter = router;
module.exports = categoryRouter;
