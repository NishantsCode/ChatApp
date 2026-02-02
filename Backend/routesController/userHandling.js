import Conversation from "../Models/conversationModel.js";
import User from "../Models/userModels.js";

export const getCurrentchatters = async(req, res) => {
    try {
        const currentUserId = req.user._id;
        
        const currentchatters = await Conversation.find({
            participants: { $in: [currentUserId]}
        }).sort({updatedAt: -1});

        if(!currentchatters || currentchatters.length === 0){
            return res.status(200).json([]);
        }
        
        const participantsId = currentchatters.flatMap((currentchatters =>
            currentchatters.participants.filter(id => id.toString() !== currentUserId.toString())
        ));

        const uniqueParticipantIds = [...new Set(participantsId.map(id => id.toString()))];

        const users = await User.find({
            _id: {$in: uniqueParticipantIds}
        }).select("-password -email");

        res.status(200).json(users);
    }catch(error){
        console.error("Error fetching users:", error);
        res.status(500).json({
            message: "Error fetching users",
            error: error.message
        })
    }
};

export const getUserBySearch = async (req, res) => {
    try {
        const searchQuery = req.query.search || '';
        const currentUserId = req.user._id;
        
        const users = await User.find({
            $and: [
                {
                    $or: [
                        {username: { $regex :'.*' + searchQuery + '.*', $options: 'i' } },
                        {fullname: { $regex : '.*' + searchQuery + '.*', $options: 'i' } }
                    ]
                },
                { _id: { $ne: currentUserId } }
            ]
        }).select("-password -email -createdAt -updatedAt -__v");
        
        res.status(200).json(users);
    } catch (error) {
        console.error("Error searching users:", error);
        res.status(500).json({
            message: "Error searching users",
            error: error.message
        })
    }
};
