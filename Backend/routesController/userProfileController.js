import User from "../Models/userModels.js";
import Message from "../Models/messageSchema.js";
import Conversation from "../Models/conversationModel.js";
import bcryptjs from "bcryptjs";
import cloudinary from "../utils/cloudinary.js";
import { Readable } from 'stream';

export const getProfile = async (req, res) => {
    try {
        const {id} = req.params;
        const user = await User.findById(id).select("-password");
        
        if(!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }
        
        res.status(200).json(user);
    } catch (error) {
        console.error("Error in getting user Profile:", error);
        return res.status(500).json({
            message: "Error in getting user Profile",
            error: error.message
        })
    }
}

export const getMyProfile = async (req, res) =>{
    try {
        const myId = req.user._id;
        const user = await User.findById(myId).select("-password");
        
        if(!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }
        
        res.status(200).json(user);
    } catch (error) {
        console.error("Error in getting user Profile:", error);
        return res.status(500).json({
            message: "Error in getting user Profile",
            error: error.message
        })
    }
}

export const updateProfile = async (req, res) =>{
    try {
        const userId = req.user._id;
        const { fullname, email, bio, profilepic } = req.body;
        const user = await User.findById(userId);

        if(!user){
            return res.status(404).json({
                success:false,
                message: "User Not Found"
            })
        }

        if (fullname) user.fullname = fullname;
        if (email) user.email = email;
        if (bio) user.bio = bio;
        if (profilepic) user.profilepic = profilepic;

        await user.save();

        res.status(200).json({
            success: true,
            message: "User Profile updated Successfully",
            user
        })
    } catch (error) {
        console.error(error);
        res.status(500).json({
            success: false,
            message: "Server error while updating profile",
        });
    }
}

export const changePassword = async (req, res) =>{
    try {
        const userId = req.user._id;
        const {password, newPassword, cnfPassword} = req.body;

        if (!password || !newPassword || !cnfPassword) {
            return res.status(400).json({
                success: false,
                message: "All fields are required",
            });
        }

        const user = await User.findById(userId);
        if(!user){
            return res.status(404).json({
                success: false,
                message: "User Not Found"
            })
        }

        const isPassCorrect = await bcryptjs.compare(password, user.password);
        if(!isPassCorrect){
            return res.status(400).json({
                success: false,
                message: "Old password is incorrect"
            })
        }
        
        if(newPassword !== cnfPassword){
            return res.status(400).json({
                success: false,
                message: "New Password and cnf password not matched"
            })
        }
        
        user.password = await bcryptjs.hash(newPassword, 10);
        await user.save();
        
        res.cookie("jwt", "", {
            maxAge: 0
        })
        
        return res.status(200).json({
            success: true,
            message: "Password changed successfully"
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Server error while updating password",
        });
    }
}

export const deleteAccount = async(req, res) =>{
    try {
        const userId = req.user._id;
        const user = await User.findById(userId);
        
        if(!user){
            return res.status(400).json({
                success: false,
                message: "User Not found"
            });
        }

        await Message.deleteMany({
            $or:[
                {senderId: userId},
                {receiverId: userId}
            ],
        });

        await Conversation.deleteMany({
            participants: {$in: [userId]}
        })
        
        await User.deleteOne({_id: userId});
        res.clearCookie("jwt");
        
        res.status(200).json({
            success: true,
            message: "Account Deleted Successfully"
        })
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            success: false,
            message: "Server error while deleting account",
        });
    }
}

export const uploadProfilePicture = async (req, res) => {
    try {
        const userId = req.user._id;
        
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No file uploaded"
            });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const bufferStream = Readable.from(req.file.buffer);

        const uploadPromise = new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                {
                    folder: 'chatapp_profiles',
                    public_id: `user_${userId}`,
                    overwrite: true,
                    transformation: [
                        { width: 400, height: 400, crop: 'fill', gravity: 'face' },
                        { quality: 'auto' }
                    ]
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );
            bufferStream.pipe(uploadStream);
        });

        const result = await uploadPromise;

        user.profilepic = result.secure_url;
        await user.save();

        res.status(200).json({
            success: true,
            message: "Profile picture uploaded successfully",
            profilepic: result.secure_url
        });
    } catch (error) {
        console.error("Error uploading profile picture:", error);
        res.status(500).json({
            success: false,
            message: "Error uploading profile picture",
            error: error.message
        });
    }
};
