const bcrypt = require("bcryptjs");
const { errorLog } = require("../../utils/error-logger.js");
const Database = require("../../../config/db-classes");

const db = new Database();

// Get Popular Product
exports.getAll = async (req, res) => {
  try {
    // Find user by email and password
    const product = await db
      .select(
        "products",
        [
          "id",
          "category_id",
          "title",
          "slug",
          "sku",
          "main_image",
          "price",
          "status",
          "compare_at_price",
        ],
        { status: 1 }
      )
      .execute();

    if (product?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: product,
      });
    } else {
      res
        .status(400)
        .json({ status: false, message: "No Popular Product Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};
