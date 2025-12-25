// make sure you imported bcrypt, db, sendMail, createOrder, errorLog etc.
const bcrypt = require("bcrypt");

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
    finalPrice,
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
          errorLog(
            new Error("Temporary password email failed"),
            req
          );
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
      finalPrice,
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
    const billing_state = state_data && state_data.length ? state_data[0].name : "";

    // prepare order items
    const order_items = product.map((p) => ({
      name: (p.title ?? "") + " Size: " + (p.size ?? "") + " yrs",
      sku: p.sku ?? "BBC-T-2025-16189",
      units: Number(p.quantity ?? 1),
      selling_price: Number(p.price ?? 0),
    }));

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
      sub_total: finalPrice,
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
          auth_created: existingUsers.length === 0 && user_status === "unauthenticated",
        });
      }
    }

    // Final success response: do NOT send plaintext password
    return res.status(201).json({
      status: true,
      message: "Success",
      data: { order_id: order_id },
      // indicate if a new account was created and that a temp password was emailed
      auth_created: existingUsers.length === 0 && user_status === "unauthenticated",
    });
  } catch (error) {
    errorLog(error, req);
    return res.status(500).json({ status: false, message: error.message });
  }
};
