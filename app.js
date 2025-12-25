const express = require("express");
const bcrypt = require("bcryptjs");
const fileUpload = require("express-fileupload");
var cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");

// Routes
const userRouter = require("./src/routes/user.routes");
const categoryRouter = require("./src/routes/category.routes");
const productRouter = require("./src/routes/product.routes");
const contactRouter = require("./src/routes/contact.routes");
const reviewRouter = require("./src/routes/review.routes");
const orderRouter = require("./src/routes/order.routes");
const shippingRouter = require("./src/routes/shipping.routes");

// Admin
const adminProductRouter = require("./src/routes/admin/product.routes");
const adminCategoryRouter = require("./src/routes/admin/category.routes");
const adminUserRouter = require("./src/routes/admin/user.routes");
const adminOrderRouter = require("./src/routes/admin/order.routes");

const app = express();
app.use(express.json());
app.use(helmet());
app.use(cookieParser());

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
app.use(fileUpload());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use("/users", userRouter);
app.use("/category", categoryRouter);
app.use("/product", productRouter);
app.use("/contact", contactRouter);
app.use("/review", reviewRouter);
app.use("/order", orderRouter);
app.use("/shipping", shippingRouter);

// Admin
app.use("/admin/product", adminProductRouter);
app.use("/admin/category", adminCategoryRouter);
app.use("/admin/user", adminUserRouter);
app.use("/admin/order", adminOrderRouter);

app.get("/test", (req, res) => {
  const newdate = new Date();
  const timezone = new Date().getTimezoneOffset();
  res
    .status(200)
    .json({ status: true, message: "Hello World", date: newdate, timezone });
});

// attach in server.js express app
app.post('/webhook/shiprocket', express.json(), async (req, res) => {
  try {
    const payload = req.body;
    console.log('Received shiprocket webhook:', payload);

    // Example fields from their docs:
    // payload.order_id, payload.cart_data, payload.status, payload.phone, payload.total_amount_payable

    if (!payload?.order_id) {
      return res.status(400).send('missing_order_id');
    }

    // Idempotency: check if order_id already processed in DB
    // const exists = await Orders.findOne({ shiprocket_order_id: payload.order_id });
    // if (exists) return res.status(200).send('already_processed');

    // Validate payload if possible:
    // - If Shiprocket sends signature headers, verify HMAC signature
    // - Otherwise, validate payload against expected structure or call Shiprocket API to confirm order status

    // Persist to your DB:
    // await Orders.create({ shiprocket_order_id: payload.order_id, ...map fields... });

    // Reply 200 quickly
    res.status(200).json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(500).send('error');
  }
});


const PORT = 3003;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
