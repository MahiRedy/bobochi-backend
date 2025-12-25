const axios = require("axios");
const crypto = require("crypto");
const { errorLog } = require("../utils/error-logger.js");
const Database = require("../../config/db-classes");
require("dotenv").config();

const SHIPROCKET_API_BASE = "https://apiv2.shiprocket.in/v1/external";
let token = null; // Store authentication token

// Authenticate and get Token
async function authenticate() {
  try {
    const response = await axios.post(`${SHIPROCKET_API_BASE}/auth/login`, {
      email: process.env.SHIPROCKET_EMAIL,
      password: process.env.SHIPROCKET_Password,
    });

  

    token = response.data.token;
    console.log("shiproekct token", token);
    return token;
  } catch (error) {
    console.error(
      "Error in authentication:",
      error.response?.data || error.message
    );
    return null;
  }
}

// Get available couriers
async function getCourierOptions(orderData) {
  if (!token) await authenticate();
  try {
    const response = await axios.get(
      `${SHIPROCKET_API_BASE}/courier/serviceability`,
      orderData,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    console.log("getCourierOptions", response);
    return response.data;
  } catch (error) {
    console.error(
      "Error fetching courier options:",
      error.response?.data || error.message
    );
    return null;
  }
}

// Create Order
async function createOrder(orderData) {
  if (!token) await authenticate();
  try {
    const response = await axios.post(
      `${SHIPROCKET_API_BASE}/orders/create/adhoc`,
      orderData,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    console.log("response", response);
    return response.data;
  } catch (error) {
    console.error(
      "Error creating order:",
      error.response?.data || error.message
    );
    return null;
  }
}

// Track Order
async function trackOrder(orderId) {
  if (!token) await authenticate();
  try {
    const response = await axios.get(
      `${SHIPROCKET_API_BASE}/courier/track?order_id=${orderId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data;
  } catch (error) {
    console.error(
      "Error tracking order:",
      error.response?.data || error.message
    );
    return null;
  }
}

async function getCheckoutToken(req, res) {
  try {
    // Accept cart_data and redirect_url from client or compute server-side
    // Validate and sanitize everything here.
    const { cart_data, redirect_url } = req.body;
console.log("cart_data",cart_data)


    // Minimal validation
    if (
      !cart_data 
    ) {
      return res.status(400).json({ error: "invalid_cart" });
    }

    const payload = {
      cart_data,
      redirect_url: redirect_url || process.env.SHIPROCKET_FALLBACK_URL,
      // include timestamp in ISO UTC
      timestamp: new Date().toISOString(),
    };

    const payloadString = JSON.stringify(payload);

    // Generate HMAC using secret key and request body
    const hmacSignature = crypto
      .createHmac("sha256", process.env.SHIPROCKET_API_HMAC)
      .update(payloadString)
      .digest("base64"); // Shiprocket expects base64 encoding

    // Log to verify
    console.log("HMAC Signature:", hmacSignature);

    const response = await axios.post(
      process.env.SHIPROCKET_CHECKOUT_API_URL,
      payload,
      {
        headers: {
          "X-Api-Key": process.env.SHIPROCKET_API_KEY,
          "X-Api-HMAC-SHA256": hmacSignature,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );

    // response.data should contain result.token per docs
    return res.json(response.data);
  } catch (err) {
    console.error(
      "Shiprocket token error:",
      err?.response?.data || err.message || err
    );
    // Don't leak secrets in production errors
    return res.status(500).json({ error: "token_generation_failed" });
  }
}

// Webhook endpoint (see section 4)
// app.post('/webhook/shiprocket', async (req, res) => {
//   // Implemented below in section 4 (or here as placeholder)
//   res.status(200).send('ok');
// });

async function webhookShiprocket(orderId) {
  res.status(200).send("ok");
}

module.exports = {
  authenticate,
  getCourierOptions,
  createOrder,
  trackOrder,
  getCheckoutToken,
};
