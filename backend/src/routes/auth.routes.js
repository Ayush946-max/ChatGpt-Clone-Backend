const express = require("express");
const { registerUser, loginUser, logoutUser } = require("../controllers/auth.controller");
const { authMiddleware } = require("../middlewares/auth.middleware");

const router = express.Router();

router.get("/current-user", authMiddleware, (req, res) => {
  return res.status(200).json({
    message: "Current user fetched",
    user: req.user,
  });
});

router.post("/register", registerUser);
router.post("/login", loginUser);
router.post("/logout", logoutUser)

module.exports = router;
