const bcrypt = require("bcryptjs");
const { errorLog } = require("../utils/error-logger.js");
const Database = require("../../config/db-classes");

const db = new Database();

// Get All Category
exports.getAllCategory = async (req, res) => {
  try {
    // Find user by email and password
    const category = await db
      .select(
        "categories",
        ["id", "name", "slug", "image", "bg_color", "text_color"],
        { status: 1 }
      )
      .execute();

    if (category?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: {
          id: category[0].id,
          name: category[0].name,
          slug: category[0].slug,
          image: category[0].image,
          bg_color: category[0].bg_color,
          text_color: category[0].text_color,
        },
      });
    } else {
      res.status(400).json({ status: false, message: "No Category Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};
