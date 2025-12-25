
const bcrypt = require("bcryptjs");
const { errorLog } = require("../../utils/error-logger.js");
const Database = require("../../../config/db-classes");

const db = new Database();
// Get Order List
exports.getOrders = async (req, res) => {
  try {
    // Find user by email and password
    const orders = await db
      .select(
        "orders",
        [
          "id",
          "order_id",
          "user_id",
          "created_at",
          "total_amount",
          "status",
          "payment_status",
          "payment_method",
        ],
        ""
      )
      .sort("id", "desc")
      .execute();

    if (orders?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: orders,
      });
    } else {
      res.status(400).json({ status: false, message: "No Order" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

// Get Order List
exports.getOrderDetails = async (req, res) => {
  let { id } = req.params;
  // console.log("order_id",id)
  try {
    // Find user by email and password
    const orders = await db
      .select(
        "orders",
        [
          "id",
          "order_id",
          "user_id",
          "created_at",
          "total_amount",
          "status",
          "payment_status",
          "payment_method",
          "first_name",
          "last_name",
          "email",
          "mobile",
          "state",
          "city",
          "pincode",
          "shipping_address",
          "products",
          "status",
        ],
        { order_id: id }
      )
      .sort("id", "desc")
      .execute();

    // console.log("orders",orders)

    if (orders?.length > 0) {
      res.status(200).json({
        status: true,
        message: "Success",
        data: {
          id: orders[0].id,
          order_id: orders[0].order_id,
          total_amount: orders[0].total_amount,
          payment_status: orders[0].payment_status,
          payment_method: orders[0].payment_method,
          first_name: orders[0].first_name,
          last_name: orders[0].last_name,
          email: orders[0].email,
          mobile: orders[0].mobile,
          state: orders[0].state,
          city: orders[0].city,
          status: orders[0].status,
          pincode: orders[0].pincode,
          shipping_address: orders[0].shipping_address,
          products: JSON.parse(orders[0].products),
          ordered_at: orders[0].created_at,
        },
      });
    } else {
      res.status(400).json({ status: false, message: "No Order" });
    }
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};
