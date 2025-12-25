const bcrypt = require("bcryptjs");
const { errorLog } = require("../utils/error-logger.js");
const Database = require("../../config/db-classes");

const db = new Database();

// Get All Category
exports.save = async (req, res) => {
  const { full_name, email, message } = req.body;
  try {
    // Find user by email and password
    const newContact = await db
      .insert("contact_us", {
        full_name: full_name,
        email: email,
        message: message,
      })
      .execute();

    if (newContact) {
      res.status(201).json({
        status: true,
        message:
          "Thank you for your submission, we will contact you as soon as possible!",
      });
    } else {
      res.status(400).json({
        status: false,
        message: "Form not submitted, please try again later!",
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
      .select("contact_us", ["id", "full_name", "email","message"], { status: 0 })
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
