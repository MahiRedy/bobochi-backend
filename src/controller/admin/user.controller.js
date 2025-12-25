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
        "users",
        ["id", "first_name", "last_name", "email", "mobile", "role", "status"],
        ""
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
        .json({ status: false, message: "No User Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

// Get Popular Product
exports.viewUser = async (req, res) => {
    const {id} = req.params
  try {
    // Find user by email and password
    const user = await db
      .select(
        "users",
        ["id", "profile_image", "first_name", "last_name", "email", "mobile", "role", "status", "created_at"],
         { id: id }
      )
      .execute();


    

    if (user?.length > 0) {
          console.log("user",user[0],id)
      res.status(200).json({
        status: true,
        message: "Success",
        data: user[0],
      });
    } else {
      res
        .status(400)
        .json({ status: false, message: "No User Found" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};
