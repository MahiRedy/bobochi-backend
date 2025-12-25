const express = require("express");
const { save, getOrders,getOrderDetails } = require("../controller/order.controller.js");

const router = express.Router();

router.post("/save", save);
router.get("/list/:id", getOrders);
router.get("/details/:id", getOrderDetails);

const orderRouter = router;
module.exports = orderRouter;
