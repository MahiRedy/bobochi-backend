const express = require("express");
const { getAll } = require("../../controller/admin/product.controller.js");

const router = express.Router();

router.get("/all", getAll);

const adminProductRouter = router;
module.exports = adminProductRouter;
