const express = require("express");
const { save,getAll } = require("../controller/contact.controller.js");

const router = express.Router();

router.post("/save", save);
router.get("/all", getAll);

const contactRouter = router;
module.exports = contactRouter;
