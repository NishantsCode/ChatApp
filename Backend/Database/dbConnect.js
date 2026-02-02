import mongoose from 'mongoose';

const dbConnect = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI, {
            // Connection pooling for better performance
            maxPoolSize: 50,           // Max 50 connections in pool
            minPoolSize: 10,           // Min 10 connections in pool
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
            family: 4,                 // Use IPv4 (faster than IPv6)
        });
        console.log("✅ DB Connection Successful (with connection pooling)");
    } catch(error) {
        console.log(`❌ DB connection Failed: ${error.message}`);
    }
}

export default dbConnect;