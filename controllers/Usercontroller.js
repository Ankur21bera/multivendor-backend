import jwt from "jsonwebtoken";
import validator from "validator";
import bcrypt from "bcrypt";
import userModel from "../models/userModel.js";

const createToken = (userId) => {
    return jwt.sign({userId},process.env.JWT_SECRET)
}

export const registerUser = async(req,res) => {
    try {
        const {name,email,password} = req.body;
        if(!name || !email || !password){
            return res.json({success:false,message:"Please Fill All Required Fields"})
        }
        if(!validator.isEmail(email)){
            return res.json({success:false,message:"Please Enter Valid Email Address"})
        }
        if(password.length < 8) {
            return res.json({success:false,message:"Password must be at least 8 characters"})
        }
        const existingUser = await userModel.findOne({email})
        if(existingUser){
            return res.json({success:false,message:"User Is Already Registered With This Email"})
        }
        const hashedPassword = await bcrypt.hash(password,10);
        const user = await userModel.create({
            name,email,password:hashedPassword
        })
        const token = createToken(user._id);
        res.json({success:true,message:"Registration Is Successfull",token})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

export const loginUser = async(req,res) => {
    try {
        const {email,password} = req.body;
        if(!email || !password){
            return res.json({success:false,message:"Please Enter Both Fields"})
        }
        const user = await userModel.findOne({email})
        if(!user){
            return res.json({success:false,message:"Incorrect Email Address"})
        }
        const isMatch = await bcrypt.compare(password,user.password)
        if(!isMatch){
            return res.json({success:false,message:"Password Is Incorrect"})
        }
        const token = createToken(user._id);
        res.json({success:true,message:"Login Successfull",token})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}


export const adminLogin = async(req,res) => {
    try {
        const {email,password} = req.body;
        if(email !== process.env.ADMIN_EMAIL || password !== process.env.ADMIN_PASSWORD){
            return res.json({success:false,message:"Your Email And Password Is Incorrect"})
        }
        const token = jwt.sign({role:"admin"},process.env.JWT_SECRET,{expiresIn:"7d"})
        res.json({success:true,message:"Login Is Successfull",token})
    } catch (error) {
        console.log(error);
        res.json({success:false,message:error.message})
    }
}

export const forgotPassword = async(req,res) => {
    try {
        const {email} = req.body;
        if(!email){
            return res.json({success:false,message:"Email Is Required"})
        }
        const user = await userModel.findOne({email});
        if(!user){
            return res.json({success:false,message:"Email Is Not Found"})
        }
        user.resetAllowed = true;
        await user.save();
        res.json({success:true,message:"Your Password Is Reset Successfully"})
    } catch (error) {
        
    }
}

export const resetPassword = async(req,res) => {
    try {
        const {email,newPassword} = req.body;
        if(!email || !newPassword){
            return res.json({success:false,message:"Please Fill Required Fields"})
        }
        if(newPassword.length < 8) {
            return res.json({success:false,message:"Password Must Be Atleast 8 Characters"})
        }
        const user = await userModel.findOne({email,resetAllowed:true})
        if(!user){
            return res.json({success:false,message:"Reset Password Not Allowed For These User"})
        }
        user.password = await bcrypt.hash(newPassword,10);
        user.resetAllowed = false;
        await user.save();
        res.json({success:true,message:"Password Reset Successfully"})
    } catch (error) {
        console.log(error)
        res.json({success:false,message:error.message})
    }
}