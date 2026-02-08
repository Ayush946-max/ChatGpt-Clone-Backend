const userModel = require("../models/user.model");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");


async function registerUser(req, res) {
    const userData = req.body;

    const existingUser = await userModel.findOne({email: userData.email});
    if(existingUser) {
        return res.status(409).json({message: "User already exists"});
    }

    const hashedPassword = await bcrypt.hash(userData.password, 10);
    
    const user = await userModel.create({
        email: userData.email,
        fullName: userData.fullName,
        password: hashedPassword
    });
    
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    res.cookie("token", token);

    res.status(201).json({
        message: "User registered successfully",
        user: {
            email: user.email,
            fullName: user.fullName,
            _id: user._id
        }
    });
}



async function loginUser(req, res) {
    const { email, password } = req.body;

    const user = await userModel.findOne({email: email});
    if(!user) {
        return res.status(404).json({message: "Invalid email"});
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if(!isPasswordValid) {
        return res.status(401).json({message: "Invalid password"});
    }

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    res.cookie("token", token);

    res.status(200).json({
        message: "Login successful", user: {
            email: user.email,
            fullName: user.fullName,
            _id: user._id
        }
    });
};


const logoutUser = async (req, res) => {
  try {
    let user = req.body;
    if (!user)
      return res.status(404).json({
        message: "id not found",
      });

    res.clearCookie("token");

    return res.status(200).json({
      message: "User log out",
      success: true,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};



module.exports = { registerUser, loginUser, logoutUser };