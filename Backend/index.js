import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import cookieparser from 'cookie-parser';
import dbConnect from './Database/dbConnect.js';
import authUserRouter from './Routes/authUser.js';
import messageRouter from './Routes/messageRoute.js';
import userRouter from './Routes/userRoutes.js';
import userProfileRouter from './Routes/profileRoutes.js';
import queueRouter from './Routes/queueRoutes.js';
import {app, server} from './Socket/socket.js';
import { startMessageWorker } from './Queue/messageWorker.js';
import { startQueueMonitoring } from './Queue/queueMonitor.js';

dotenv.config();
dbConnect();

// Start message queue worker if enabled
if (process.env.WORKER_ENABLED === 'true') {
    startMessageWorker();
    
    // Start queue monitoring (every 60 seconds)
    startQueueMonitoring(60000);
}

// CORS configuration - MUST be before other middleware
app.use(cors({
    origin: true, // Allow all origins during development
    credentials: true // Allow cookies to be sent
}));

app.use(express.json());
app.use(cookieparser());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authUserRouter);
app.use('/api/message', messageRouter);
app.use('/api/user', userRouter);
app.use('/api/profile', userProfileRouter);
app.use('/api/queue', queueRouter);

app.get('/', (_req, res) => {
    res.send("Server is working");
});


const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running on port ${PORT}`);
    console.log(`Access from mobile: http://YOUR_IP:${PORT}`);
});