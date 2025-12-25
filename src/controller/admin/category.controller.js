const bcrypt = require("bcryptjs");
const { errorLog } = require("../../utils/error-logger.js");
const Database = require("../../../config/db-classes");

const db = new Database();

// Get Popular Product
exports.getAll = async (req, res) => {
  try {
    // Find user by email and password
    const category = await db
      .select(
        "categories",
        ["id", "name", "slug", "image", "bg_color", "text_color", "status"],
        { status: 1 }
      )
      .execute();

    if (category?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: category,
      });
    } else {
      res
        .status(400)
        .json({ status: false, message: "No Popular Category Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};
