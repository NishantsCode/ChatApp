import express from "express";
import { userRegistration, userLogin, userLogout } from "../routesController/userRouteController.js";
import upload from "../Middleware/upload.js";

const router = express.Router();

router.post('/register', upload.single('profilepic'), userRegistration);
router.post('/login', userLogin);
router.post('/logout', userLogout);

export default router;