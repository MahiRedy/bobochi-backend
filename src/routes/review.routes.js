const express = require("express");
const { save, getAll ,getAllCoupon} = require("../controller/review.controller.js");

const router = express.Router();

router.post("/save", save);
router.get("/all", getAll);
router.get("/allcoupon", getAllCoupon);

const reviewRouter = router;
module.exports = reviewRouter;
