import express from "express";
import { sendMessage, getMessages, deleteMessage } from "../routesController/messageRouteControlle.js";
import isLogin from "../Middleware/islogin.js";
import upload from "../Middleware/upload.js";

const router = express.Router();

router.post('/send/:id', isLogin, upload.single('file'), sendMessage)
router.get('/:id', isLogin, getMessages);
router.delete('/:messageId', isLogin, deleteMessage);

export default router;