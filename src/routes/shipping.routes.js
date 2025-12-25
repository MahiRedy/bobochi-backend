const express = require("express");
const { getCourierOptions, createOrder, trackOrder, getCheckoutToken } = require("../controller/shipping.controller.js");

const router = express.Router();

router.get('/couriers', async (req, res) => {
    const result = await getCourierOptions(req.body);
    res.json(result);
});

router.post('/create-order', async (req, res) => {
    const result = await createOrder(req.body);
    res.json(result);
});

router.get('/track/:orderId', async (req, res) => {
    const result = await trackOrder(req.params.orderId);
    res.json(result);
});

router.post("/checkout-token", getCheckoutToken);

const shippingRouter = router;
module.exports = shippingRouter;
