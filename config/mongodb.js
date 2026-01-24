import mongoose from "mongoose";

const connectDB = async () => {
    mongoose.connection.on('connected',()=>{
        console.log("Db Is Connected")
    })
    await mongoose.connect(`${process.env.MONGODB_URI}/multivendor-sites`)
}

export default connectDB;