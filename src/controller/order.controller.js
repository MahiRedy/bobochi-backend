const bcrypt = require("bcryptjs");
const { errorLog } = require("../utils/error-logger.js");
const Database = require("../../config/db-classes");
const crypto = require("crypto");
const sendMail = require("../utils/sendMail");
const { createOrder } = require("./shipping.controller");

const db = new Database();

// Save Order 
exports.save = async (req, res) => {
  const {
    first_name,
    last_name,
    email,
    address,
    landmark,
    state,
    city,
    pincode,
    phone,
    paymentMethod,
    user_status,
    final_price,
    prepaid_discount,
    amount_to_charge,
    product,
  } = req.body;

  // basic validation (expand as needed)
  if (!email || !product || !Array.isArray(product) || product.length === 0) {
    return res.status(400).json({
      status: false,
      message: "Invalid request: email and product(s) required.",
    });
  }

  function generatePassword(length = 12) {
    const chars =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+";
    let password = "";
    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  }

  function generateOrderId() {
    const timestamp = Date.now();
    return `BBC-${timestamp}`;
  }

  const guestUserId = 1; // explicit guest user id fallback (document this)

  try {
    const existingUsers = await db
      .select("users", ["id", "email"], { email: email })
      .execute();

    let user_id = guestUserId;
    const passwordPlain = generatePassword();
    const order_id = generateOrderId();
    const saltRound = 10;

    // Hash the password (promisified)
    let passwordHashValue;
    try {
      passwordHashValue = await bcrypt.hash(passwordPlain, saltRound);
    } catch (hashErr) {
      errorLog(hashErr, req);
      return res
        .status(500)
        .json({ status: false, message: "Password hashing failed" });
    }

    if (existingUsers && existingUsers.length > 0) {
      user_id = existingUsers[0].id;
    } else {
      // no existing user
      if (user_status === "unauthenticated") {
        // create a new user and email temporary password
        const newUser = await db
          .insert("users", {
            first_name: first_name,
            last_name: last_name,
            email: email,
            password: passwordHashValue,
          })
          .execute();

        if (!newUser) {
          return res
            .status(500)
            .json({ status: false, message: "Failed to create user" });
        }

        user_id = newUser?.insertId ?? guestUserId;

        // send temporary password email (don't return it in the API)
        const emailResponse = await sendMail(
          email,
          "Temporary Password",
          "temporaryPassword",
          {
            email: email,
            temporary_password: passwordPlain,
            login_link: "https://www.bobochi.in/login",
          }
        );

        if (!emailResponse || !emailResponse.success) {
          // log but continue — you might still want to create order even if email failed
          errorLog(new Error("Temporary password email failed"), req);
          // optional: return 500 here instead, depending on business logic
        }
      } else {
        // user not present and not unauthenticated — proceed as guest (user_id stays guestUserId)
      }
    }

    // Insert order
    const sqlQUery = `INSERT INTO orders 
      (user_id, order_id, first_name, last_name, email, shipping_address, billing_address, landmark, state, city, pincode, mobile, payment_method, total_amount,status,payment_status,products)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    const sqlParams = [
      user_id,
      order_id,
      first_name,
      last_name,
      email,
      address,
      address,
      landmark,
      state,
      city,
      pincode,
      phone,
      paymentMethod,
      amount_to_charge,
      0,
      0,
      JSON.stringify(product),
    ];

    const newOrder = await db.rowquery(sqlQUery, sqlParams).execute();

    if (!newOrder) {
      return res
        .status(500)
        .json({ status: false, message: "Failed to create order" });
    }

    // fetch state and city names safely
    const state_data = await db
      .select("states", ["id", "name"], { id: state })
      .execute();
    const city_data = await db
      .select("cities", ["id", "city"], { id: city })
      .execute();

    const billing_city = city_data && city_data.length ? city_data[0].city : "";
    const billing_state =
      state_data && state_data.length ? state_data[0].name : "";

    function calculateFromFinal(finalPrice, gstRate, qty) {
      let basePrice = finalPrice / (1 + gstRate);
      let gstAmount = finalPrice - basePrice;

      return {
        base: (basePrice * qty).toFixed(2),
        gst: (gstAmount * qty).toFixed(2),
        total: (finalPrice * qty).toFixed(2),
      };
    }

    // Prepare Order Items
    const order_items = product.map((p) => {
      const qty = Number(p.quantity ?? 1);
      const { base, gst } = calculateFromFinal(Number(p.price), 0.05, qty);

      return {
        name: `${p.title ?? ""} Size: ${p.size ?? ""} yrs`,
        sku: p.sku ?? "BBC-T-2025-16189",
        units: qty,
        selling_price: Number(p.price), // base price per unit (without GST)
        tax: "5", // gst amount per unit (if API expects amount)
        // If API expects tax percentage, use: tax: 5
        // total_item_price: parseFloat(((base + gst) * qty).toFixed(2)) // optional
      };
    });

    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    const formattedDate = `${year}-${month}-${day}`;

    const orderData = {
      order_id: order_id,
      order_date: formattedDate,
      pickup_location: "Home",
      billing_customer_name: first_name,
      billing_last_name: last_name,
      billing_address: address,
      billing_city: billing_city,
      billing_pincode: pincode,
      billing_state: billing_state,
      billing_country: "India",
      billing_email: email,
      billing_phone: phone,
      shipping_is_billing: true,
      order_items: order_items,
      payment_method: paymentMethod === "cod" ? "cod" : "Prepaid",
      sub_total: amount_to_charge,
      length: 25,
      breadth: 30,
      height: 3,
      weight: "0.3",
    };

    // create shipping order
    const shippingResponse = await createOrder(orderData);
    if (!shippingResponse) {
      return res
        .status(500)
        .json({ status: false, message: "Failed to create shipping order" });
    }

    // send order confirmation email for COD
    if (paymentMethod === "cod") {
      const emailResponse = await sendMail(
        email,
        "Order Confirmed!",
        "orderSuccess",
        { order_id: order_id }
      );
      if (!emailResponse || !emailResponse.success) {
        errorLog(new Error("Order email failed"), req);
        // optional: still return success but note the email failure
        return res.status(202).json({
          status: true,
          message: "Order created but confirmation email failed",
          data: { order_id: order_id },
          auth_created:
            existingUsers.length === 0 && user_status === "unauthenticated",
        });
      }
    }

    // Final success response: do NOT send plaintext password
    return res.status(201).json({
      status: true,
      message: "Success",
      data: { order_id: order_id },
      // indicate if a new account was created and that a temp password was emailed
      auth_created:
        existingUsers.length === 0 && user_status === "unauthenticated",
    });
  } catch (error) {
    errorLog(error, req);
    return res.status(500).json({ status: false, message: error.message });
  }
};
exports.save0000 = async (req, res) => {
  const {
    first_name,
    last_name,
    email,
    address,
    landmark,
    state,
    city,
    pincode,
    phone,
    paymentMethod,
    user_status,
    final_price,
    prepaid_discount,
    amount_to_charge,
    product,
  } = req.body;

  // res.status(201).json({
  //         status: true,
  //         message: "Success   ",
  //         data: {},
  //         auth: false,
  //       });

  function generatePassword(length = 12) {
    const chars =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()-_=+";
    let password = "";

    for (let i = 0; i < length; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }

    return password;
  }

  function generateOrderId() {
    const timestamp = Date.now(); // Get current timestamp
    return `BBC-${timestamp}`;
  }

  //  res.status(201).json({
  //         status: true,
  //         message: "Success 2",
  //         data: {},
  //         auth: false,
  //       });

  try {
    const user = await db
      .select("users", ["id", "email"], { email: email })
      .execute();

    var user_id = 1;
    console.log("generatePassword", generatePassword());
    console.log("generateOrderId", generateOrderId());
    const password = generatePassword();
    const order_id = generateOrderId();

    //  res.status(201).json({
    //       status: true,
    //       message: "Success 2",
    //       data: {},
    //       auth: false,
    //     });

    console.log("order_id", order_id);
    const saltRound = 10;
    console.log("user_status", user_status);

    bcrypt.hash(password, saltRound, async function (err, hash) {
      console.log("password1", password);
      const passwordHashValue = hash;

      //  res.status(201).json({
      //     status: true,
      //     message: "Success 3",
      //     data: {},
      //     auth: false,
      //   });

      if (user.length > 0) {
        console.log("step1");
        user_id = user[0].id;
        //    res.status(201).json({
        //   status: true,
        //   message: "Success 4",
        //   data: {},
        //   auth: false,
        // });
      } else {
        console.log("step2");
        if (user_status == "unauthenticated") {
          console.log("step3");

          res.status(201).json({
            status: true,
            message: "Success 5",
            data: {},
            auth: false,
          });

          const newUser = await db
            .insert("users", {
              first_name: first_name,
              last_name: last_name,
              email: email,
              password: passwordHashValue,
            })
            .execute();

          if (newUser) {
            res.status(201).json({
              status: true,
              message: "Success 6",
              data: {},
              auth: false,
            });
            const emailResponse = await sendMail(
              email,
              "Temporary Password",
              "temporaryPassword",
              {
                email: email,
                temporary_password: password,
                login_link: "https://www.bobochi.in/login",
              }
            );

            //   if (!emailResponse.success) {
            //     return res.status(500).json({
            //       message: "Email sending failed",
            //       error: emailResponse.error,
            //     });
            //   }

            user_id = newUser?.insertId;
          }
        } else {
          res.status(201).json({
            status: true,
            message: "Success 7",
            data: {},
            auth: false,
          });
          console.log("step7");
        }
      }

      //    res.status(201).json({
      //   status: true,
      //   message: "Success 8",
      //   data: {
      //     user_id: user_id,
      //     order_id: order_id,
      //     first_name: first_name,
      //     last_name: last_name,
      //     email: email,
      //     shipping_address: address,
      //     landmark: landmark,
      //     state: state,
      //     city: city,
      //     pincode: pincode,
      //     mobile: phone,
      //     payment_method: paymentMethod,
      //     total_amount: finalPrice,
      //     products: JSON.stringify(product),
      //   },
      //   auth: false,
      // });

      // Find user by email and password
      // const newOrder = await db
      //   .insert("orders", {
      //     user_id: user_id,
      //     order_id: order_id,
      //     first_name: first_name,
      //     last_name: last_name,
      //     email: email,
      //     shipping_address: address,
      //     landmark: landmark,
      //     state: state,
      //     city: city,
      //     pincode: pincode,
      //     mobile: phone,
      //     payment_method: paymentMethod,
      //     total_amount: finalPrice,
      //     // products: JSON.stringify(product),
      //   })
      //   .execute();

      const sqlQUery = `INSERT INTO orders 
    (user_id, order_id, first_name, last_name, email, shipping_address, billing_address, landmark, state, city, pincode, mobile, payment_method, total_amount,status,payment_status,products)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      const sqlParams = [
        user_id,
        order_id,
        first_name,
        last_name,
        email,
        address,
        address,
        landmark,
        state,
        city,
        pincode,
        phone,
        paymentMethod,
        amount_to_charge,
        0,
        0,
        JSON.stringify(product),
      ];

      const newOrder = await db.rowquery(sqlQUery, sqlParams).execute();

      // res.status(201).json({
      //   status: true,
      //   message: "Success 9",
      //   data: {},
      //   auth: false,
      // });

      if (newOrder) {
        const state_data = await db
          .select("states", ["id", "name"], { id: state })
          .execute();
        const city_data = await db
          .select("cities", ["id", "city"], { id: city })
          .execute();
        // Send welcome email
        const order_items = product.map((p) => ({
          name: p.title + " Size: " + p.size + " yrs",
          sku: "BBC-T-2025-16189",
          units: Number(p.quantity ?? 1),
          selling_price: Number(p.price ?? 0),
          // optional fields you could add later:
          // discount: 0,
          // tax: 0,
        }));

        const today = new Date();

        // Get parts
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, "0"); // months are 0-based
        const day = String(today.getDate()).padStart(2, "0");

        // Combine
        const formattedDate = `${year}-${month}-${day}`;

        const orderData = {
          order_id: order_id,
          order_date: formattedDate,
          pickup_location: "Home",
          billing_customer_name: first_name,
          billing_last_name: last_name,
          billing_address: address,
          billing_city: city_data[0].city,
          billing_pincode: pincode,
          billing_state: state_data[0].name,
          billing_country: "India",
          billing_email: email,
          billing_phone: phone,
          shipping_is_billing: true,
          // "order_items: [{ "name: "T-Shirt", "sku: "TSHIRT123", "units: 1, "selling_price: 500 }],
          order_items: order_items,
          payment_method: "cod",
          sub_total: amount_to_charge,
          length: 25,
          breadth: 30,
          height: 3,
          weight: "0.3",
        };
        if (paymentMethod == "cod") {
          console.log("orderData", orderData);
          const shippingResponse = await createOrder(orderData);

          if (!shippingResponse) {
            return res
              .status(500)
              .json({ message: "Failed to create shipping order" });
          }
          console.log("cod");
          const emailResponse = await sendMail(
            email,
            "Order Confirmed!",
            "orderSuccess",
            { order_id: order_id }
          );

          if (!emailResponse.success) {
            return res.status(500).json({
              message: "Email sending failed",
              error: emailResponse.error,
            });
          } else {
            res.status(201).json({
              status: true,
              message: "Success",
              data: { order_id: order_id },
              auth: user.length == 0 ? password : false,
            });
          }
        } else {
          orderData.payment_method = "Prepaid";
          const shippingResponse = await createOrder(orderData);

          if (!shippingResponse) {
            return res
              .status(500)
              .json({ message: "Failed to create shipping order" });
          }
          console.log("online");
          res.status(201).json({
            status: true,
            message: "Success",
            data: { order_id: order_id },
            auth: user.length == 0 ? password : false,
          });
        }
      } else {
        res.status(400).json({
          status: false,
          message: "Something went wrong, please try again later!",
        });
      }
    });
  } catch (error) {
    errorLog(error, req);
    res.status(400).json({ status: false, message: error.message });
  }
};

// Get Order List
exports.getOrders = async (req, res) => {
  let { id } = req.params;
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
        { user_id: id }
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
