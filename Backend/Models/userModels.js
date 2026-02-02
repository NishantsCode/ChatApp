import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    fullname:{
        type: String,
        required: true,
    },
    username:{
        type: String,
        required: true,
        unique: true,
    },
    email:{
        type: String,
        required: true,
        unique: true,
    },
    gender:{
        type: String,
        required: true,
        enum: ['male', 'female', 'other'],
    },
    password:{
        type: String,
        required: true,
        minLength: 6,
    },
    profilepic:{
        type: String, 
        required: true,
        default: "",
    },
    bio:{
        type: String,
        default: "All is Well !!"
    }
},{timestamps: true});

const User = mongoose.model("user", userSchema);

export default User;