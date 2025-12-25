const express = require("express");
const { getAll, viewUser } = require("../../controller/admin/user.controller.js");

const router = express.Router();

router.get("/all", getAll);
router.get("/view/:id", viewUser);

const adminUserRouter = router;
module.exports = adminUserRouter;
