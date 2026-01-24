import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import connectDB from './config/mongodb.js';
import connectCloudinary from './config/Cloudinary.js';
import userRouter from './routes/userRoute.js';
import vendorRouter from './routes/Vendorroute.js';
import productRouter from './routes/productRoute.js';
import cartRouter from './routes/CartRoute.js';
import orderRouter from './routes/Orderroute.js';
import adminRouter from './routes/Adminroute.js';


const app = express();
const port = process.env.PORT || 4000;
connectDB();
connectCloudinary();


app.use(express.json());
app.use(cors());


app.use('/api/user',userRouter);
app.use('/api/vendor',vendorRouter);
app.use('/api/product',productRouter);
app.use('/api/cart',cartRouter);
app.use("/api/order",orderRouter);
app.use("/api/admin",adminRouter);

app.get('/',(req,res)=>{
    res.send("Api Is Working")
})

app.listen(port,()=>console.log("Server Started On Port",port))
