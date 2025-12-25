const express = require("express");
const { getOrders } = require("../../controller/admin/order.controller.js");

const router = express.Router();

router.get("/all", getOrders);

const adminOrderRouter = router;
module.exports = adminOrderRouter;
