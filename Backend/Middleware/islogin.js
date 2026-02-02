import jwt from "jsonwebtoken";
import User from "../Models/userModels.js";

const isLogin = async (req, res, next) => {
    try {
        // Check for token in cookies (for web) or Authorization header (for mobile)
        let token = req.cookies.jwt;
        
        // If no cookie token, check Authorization header
        if (!token) {
            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                token = authHeader.substring(7);
            }
        }
        
        if(!token) {
            return res.status(401).send({ message: "Unauthorized access" });
        }
        
        const verifyToken = jwt.verify(token, process.env.JWT_SECRET);
        if(!verifyToken) {
            return res.status(401).send({ message: "User unauthorized - Invalid Token" });
        }
        
        const user = await User.findById(verifyToken.userId).select("-password");
        if(!user) {
            return res.status(500).send({ message: "User not found" });
        }
        
        req.user = user;
        next();
    } catch (error) {
        console.log(`Error in isLogin middleware: ${error.message}`);
        res.status(500).send({ message: error.message });
    }
}


export default isLogin;