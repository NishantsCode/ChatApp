import express from 'express';
import { getCurrentchatters, getUserBySearch } from '../routesController/userHandling.js';
import isLogin from '../Middleware/islogin.js';

const router = express.Router();

router.get('/search', isLogin, getUserBySearch);
router.get('/currentchatters',isLogin, getCurrentchatters);

export default router;