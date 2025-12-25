const express = require("express");
const { getAll } = require("../../controller/admin/category.controller.js");

const router = express.Router();

router.get("/all", getAll);

const adminCategoryRouter = router;
module.exports = adminCategoryRouter;
