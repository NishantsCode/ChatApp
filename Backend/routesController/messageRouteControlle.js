import Conversation from "../Models/conversationModel.js";
import Message from "../Models/messageSchema.js";
import { getReceiverSocketId, io } from "../Socket/socket.js";
import cloudinary from "../utils/cloudinary.js";
import { Readable } from 'stream';

export const sendMessage = async (req, res) => {
    try {
        const {message} = req.body;
        const {id: receiverId} = req.params;
        const senderId = req.user._id;

        // Validation - either message or file must be present
        if ((!message || !message.trim()) && !req.file) {
            return res.status(400).json({
                message: "Message or file is required"
            });
        }

        // finding conversation if exist
        let conversation = await Conversation.findOne({
            participants: { $all: [senderId, receiverId] }
        })
        
        // creating conversation if not exist
        if(!conversation){
            conversation = await Conversation.create({
                participants: [senderId, receiverId],
                messages: []
            })
        }

        // Prepare message data
        const messageData = {
            senderId,
            receiverId,
            message: message || '',
            conversationId: conversation._id,
            status: 'sent'
        };

        // If file is uploaded, upload to Cloudinary
        if (req.file) {
            try {
                const bufferStream = Readable.from(req.file.buffer);
                
                // Determine file type and resource type for Cloudinary
                let fileType = 'document';
                let resourceType = 'auto';
                
                if (req.file.mimetype.startsWith('image/')) {
                    fileType = 'image';
                    resourceType = 'image';
                } else if (req.file.mimetype.startsWith('video/')) {
                    fileType = 'video';
                    resourceType = 'video';
                } else if (req.file.mimetype.startsWith('audio/')) {
                    fileType = 'audio';
                    resourceType = 'video';
                } else if (req.file.mimetype === 'application/pdf') {
                    fileType = 'pdf';
                    resourceType = 'raw';
                } else {
                    resourceType = 'raw';
                }
                
                // Upload to Cloudinary
                const uploadPromise = new Promise((resolve, reject) => {
                    const uploadStream = cloudinary.uploader.upload_stream(
                        {
                            folder: 'chatapp_files',
                            resource_type: resourceType
                        },
                        (error, result) => {
                            if (error) reject(error);
                            else resolve(result);
                        }
                    );
                    bufferStream.pipe(uploadStream);
                });
                
                const result = await uploadPromise;
                
                // Add file data to message
                messageData.fileUrl = result.secure_url;
                messageData.fileName = req.file.originalname;
                messageData.fileType = fileType;
                messageData.fileSize = req.file.size;
                
            } catch (uploadError) {
                console.error("File upload failed:", uploadError);
                return res.status(500).json({
                    message: "File upload failed",
                    error: uploadError.message
                });
            }
        }
        
        // create new message
        const newMessage = await Message.create(messageData);

        // Push message reference into conversation
        conversation.messages.push(newMessage._id);

        // Socket.io - emit to receiver
        const receiverSocketId = getReceiverSocketId(receiverId);
        if(receiverSocketId){
            io.to(receiverSocketId).emit("newMessage", newMessage);
            
            // Auto-mark as delivered since receiver is online
            newMessage.status = 'delivered';
            newMessage.deliveredAt = new Date();
            await newMessage.save();
            
            // Notify sender about delivery
            const senderSocketId = getReceiverSocketId(senderId.toString());
            if (senderSocketId) {
                io.to(senderSocketId).emit("messageDelivered", { 
                    messageId: newMessage._id,
                    deliveredAt: newMessage.deliveredAt
                });
            }
        }

        // Save conversation
        await conversation.save();
        
        res.status(201).json(newMessage);
    } catch (error) {
        console.error("Error in sendMessage:", error.message);
        res.status(500).send({
            message: "Server Error",
            error: error.message
        })
    }
}

export const getMessages = async (req, res) => {
    try {
        const {id: receiverId} = req.params;
        const senderId = req.user._id;

        const conversation = await Conversation.findOne({
            participants: { $all: [senderId, receiverId] }
        }).populate({
            path: "messages",
            options: { sort: { createdAt: 1 } }
        });
        
        if(!conversation) return res.status(200).json([]);
        res.status(200).json(conversation.messages);
    } catch (error) {
        console.error("Error in getMessages:", error.message);
        return res.status(500).json({
            message: "Server Error",
            error: error.message
        })
    }
}

export const deleteMessage = async (req, res) => {
    try {
        const { messageId } = req.params;
        const userId = req.user._id;

        // Find the message
        const message = await Message.findById(messageId);
        
        if (!message) {
            return res.status(404).json({ message: "Message not found" });
        }

        // Check if user is the sender
        if (message.senderId.toString() !== userId.toString()) {
            return res.status(403).json({ message: "You can only delete your own messages" });
        }

        // If message has a file, delete from Cloudinary
        if (message.fileUrl) {
            try {
                const urlParts = message.fileUrl.split('/');
                const fileNameWithExt = urlParts[urlParts.length - 1];
                const fileName = fileNameWithExt.split('.')[0];
                const folder = urlParts[urlParts.length - 2];
                const publicId = `${folder}/${fileName}`;
                
                let resourceType = 'raw';
                if (message.fileType === 'image') resourceType = 'image';
                else if (message.fileType === 'video') resourceType = 'video';
                else if (message.fileType === 'audio') resourceType = 'video';
                
                await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
            } catch (cloudinaryError) {
                console.error("Error deleting from Cloudinary:", cloudinaryError);
            }
        }

        // Remove message from conversation
        await Conversation.updateOne(
            { messages: messageId },
            { $pull: { messages: messageId } }
        );

        // Delete the message
        await Message.findByIdAndDelete(messageId);

        // Notify both users via socket
        const receiverSocketId = getReceiverSocketId(message.receiverId.toString());
        if (receiverSocketId) {
            io.to(receiverSocketId).emit("messageDeleted", { messageId });
        }
        
        const senderSocketId = getReceiverSocketId(userId.toString());
        if (senderSocketId) {
            io.to(senderSocketId).emit("messageDeleted", { messageId });
        }

        res.status(200).json({ 
            message: "Message deleted successfully",
            messageId 
        });
    } catch (error) {
        console.error("Error in deleteMessage:", error.message);
        return res.status(500).json({
            message: "Server Error",
            error: error.message
        })
    }
}
