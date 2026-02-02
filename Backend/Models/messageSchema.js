import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    receiverId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },

    message:{
        type: String,
        required: false  // Not required anymore since we can send files
    },
    
    // Temporary ID for client-side tracking and idempotency
    tempId: {
        type: String,
        unique: true,
        sparse: true,  // Allow null values
        index: true
    },
    
    // File attachment fields
    fileUrl: {
        type: String,
        default: null
    },
    fileName: {
        type: String,
        default: null
    },
    fileType: {
        type: String,  // 'image', 'video', 'document', 'audio'
        default: null
    },
    fileSize: {
        type: Number,  // in bytes
        default: null
    },
    
    conversationId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Conversation",
        default: []
    },
    
    // Read receipt fields
    status: {
        type: String,
        enum: ['sent', 'delivered', 'read'],
        default: 'sent'
    },
    deliveredAt: {
        type: Date,
        default: null
    },
    readAt: {
        type: Date,
        default: null
    }
}, {timestamps: true});


const Message = mongoose.model("Message", messageSchema);
export default Message;