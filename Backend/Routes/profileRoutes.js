import express from 'express';
import { 
    getProfile, 
    getMyProfile, 
    updateProfile, 
    changePassword, 
    deleteAccount, 
    uploadProfilePicture 
} from '../routesController/userProfileController.js';
import isLogin from '../Middleware/islogin.js';
import upload from '../Middleware/upload.js';

const router = express.Router();

router.get('/myprofile', isLogin, getMyProfile);
router.get('/:id', isLogin, getProfile);
router.put('/myprofile/update', isLogin, updateProfile);
router.post('/myprofile/upload-picture', isLogin, upload.single('profilepic'), uploadProfilePicture);
router.put('/myprofile/update/password', isLogin, changePassword);
router.delete('/myprofile/deleteprofile', isLogin, deleteAccount);

export default router;