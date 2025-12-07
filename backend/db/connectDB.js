// Simple helper to establish a MongoDB connection using Mongoose.
// If it fails we exit so the server does not run in a bad state.
import mongoose from "mongoose";

export const connectDB = async () => {
    try {
        console.log("mongo_uri: ", process.env.MONGO_URI);
        const conn = await mongoose.connect(process.env.MONGO_URI);
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.log("Error connecting to MongoDB: ", error.message);
        process.exit(1); // 1 = failure, 0 = success
    }
};
