import express from 'express';
import { adminLogin, forgotPassword, loginUser, registerUser, resetPassword } from '../controllers/Usercontroller.js';


const userRouter = express.Router();
userRouter.post('/register-user',registerUser);
userRouter.post('/login-user',loginUser);
userRouter.post('/admin-login',adminLogin);
userRouter.post('/forgot-password',forgotPassword);
userRouter.post('/reset-password',resetPassword);

export default userRouter;