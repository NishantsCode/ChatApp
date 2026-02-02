import jwt from "jsonwebtoken";

const generateToken = (userId, res) => {
    const token = jwt.sign({userId}, process.env.JWT_SECRET, {
        expiresIn: "30d"
    })
    
    // Set cookie for web frontend
    res.cookie("jwt", token, {
        maxAge: 30*24*60*60*1000,
        httpOnly: true,
        sameSite: "strict",
        secure: process.env.SECURE !== "development"
    })
    
    // Return token for mobile app
    return token;
}

export default generateToken;