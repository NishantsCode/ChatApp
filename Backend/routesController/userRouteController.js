import bcryptjs from "bcryptjs";
import User from "../Models/userModels.js";
import generateToken from "../utils/jwtWebToken.js";
import cloudinary from "../utils/cloudinary.js";
import { Readable } from 'stream';

export const userRegistration = async (req, res) => {
    try{
        const {fullname, username, email, gender, password} = req.body;
        
        if (!fullname || !username || !email || !password || !gender) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const userExist = await User.findOne({username, email});
        if(userExist){
            return res.status(400).json({message: "User already exists"});
        }
        
        const hashedPass = await bcryptjs.hash(password, 10);
        
        const defaultProfile = `https://ui-avatars.com/api/?name=${encodeURIComponent(fullname)}&background=4F46E5&color=fff&size=200&bold=true`;
        let profilePicUrl = defaultProfile;
        
        if (req.file) {
            try {
                const bufferStream = Readable.from(req.file.buffer);
                
                const uploadPromise = new Promise((resolve, reject) => {
                    const uploadStream = cloudinary.uploader.upload_stream(
                        {
                            folder: 'chatapp_profiles',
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
                profilePicUrl = result.secure_url;
            } catch (uploadError) {
                console.error("Image upload failed, using default avatar:", uploadError);
            }
        }
         
        const newUser = await User.create({
            fullname,
            username,
            email,
            password: hashedPass,
            gender,
            profilepic: profilePicUrl,
        });

        const token = generateToken(newUser._id, res)
        
        res.status(201).send({
            _id: newUser._id,
            fullname: newUser.fullname,
            username: newUser.username,
            email: newUser.email,
            profilepic: newUser.profilepic,
            token: token,
            message: "User registered successfully"
        })
    }catch(error){
        res.status(500).send({
            message: "Server Error",
            error: error.message
        });
    }
};

export const userLogin = async (req, res) => {
    try{
        const {username, password} = req.body;
        
        if(!username || !password){
            return res.status(400).send({
                message: "All fields are required"
            })
        }
        
        const userExist = await User.findOne({username})
        if(!userExist){
            return res.status(400).send({
                message: "User does not exist"
            })
        }
        
        const isPassCorrect = await bcryptjs.compare(password, userExist.password);
        if(!isPassCorrect){
            return res.status(400).send({
                message: "Invalid credentials"
            })
        }
        
        const token = generateToken(userExist._id, res);
        
        res.status(200).send({
            _id: userExist._id,
            fullname: userExist.fullname,
            username: userExist.username,
            email: userExist.email,
            profilepic: userExist.profilepic,
            token: token,
            message: "Login Successful"
        })
    }
    catch(error){
        res.status(500).json({
            message: "Server Error",
            error: error.message
        })
    }
}

export const userLogout = async(req, res) => {
    try {
        res.cookie("jwt", "", {
            maxAge: 0
        })
        res.status(200).send({
            message: "Logout Successful"
        })
    } catch (error) {
        res.status(500).send({
            message: "Server Error",
            error: error.message
        })
    }
}
