const bcrypt = require("bcryptjs");
const { errorLog } = require("../utils/error-logger.js");
const Database = require("../../config/db-classes");

const db = new Database();

// Get All Category
exports.save = async (req, res) => {
  const { full_name, email, message, rating, product_id } = req.body;
  try {
    // Find user by email and password
    const newReview = await db
      .insert("reviews", {
        full_name: full_name,
        email: email,
        message: message,
        rating: rating,
        product_id: product_id,
        status: 1,
      })
      .execute();

    if (newReview) {
      const sqlQUery = `SELECT AVG(rating) AS averageRating FROM reviews WHERE product_id = ?`;
      const sqlParams = [product_id];

      const reviewData = await db.rowquery(sqlQUery, sqlParams).execute();

      console.log("reviewData", reviewData[0].averageRating);

      const averageRating = reviewData[0].averageRating
        ? parseFloat(reviewData[0].averageRating.toFixed(1))
        : 0;

      const product = await db
        .update("products", { rating: averageRating }, { id: product_id })
        .execute();

      if (product) {
        res.status(201).json({
          status: true,
          message: "Thank you for your review",
        });
      } else {
        res.status(400).json({
          status: false,
          message: "Review not submitted, please try again later!",
        });
      }
    } else {
      res.status(400).json({
        status: false,
        message: "Review not submitted, please try again later!",
      });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};


// Get States
exports.getAll = async (req, res) => {
  try {
    // Find user by email and password
    const states = await db
      .select("reviews", ["id", "full_name", "email","rating","message"], { status: 0 })
      .execute();

    if (states?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: states,
      });
    } else {
      res.status(400).json({ status: false, message: "No State Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

// Get States
exports.getAllCoupon = async (req, res) => {
  try {
    // Find user by email and password
    const states = await db
      .select("coupons", ["id", "name", "percentage","created_at"], { status: 0 })
      .execute();

    if (states?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: states,
      });
    } else {
      res.status(400).json({ status: false, message: "No State Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};