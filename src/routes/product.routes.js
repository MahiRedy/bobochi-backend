const express = require("express");
const {
  getPopularProducts,
  getProductBySlug,
  getProductCataglog,
  getStates,
  getCity,
  getShiprocketCollection,
  getShiprocketProduct
} = require("../controller/product.controller.js");

const router = express.Router();

router.get("/popular", getPopularProducts);
router.get("/slug/:slug", getProductBySlug);
router.get("/shop", getProductCataglog);

//  States & Cities
router.get("/states", getStates);
router.get("/city/:state", getCity);

// Shiprocket Products Fetech
router.get("/shiprocket/collections", getShiprocketCollection);
router.get("/shiprocket/products", getShiprocketProduct);
router.get("/shiprocket/productsByCollection", getShiprocketProduct);

const productRouter = router;
module.exports = productRouter;
