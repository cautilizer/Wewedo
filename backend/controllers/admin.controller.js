// Admin controller: change roles, list users.
import { User } from "../models/user.model.js";

// Change a user's role (admin only).
export const setUserRole = async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;
        if (!['user','admin'].includes(role)) return res.status(400).json({ success: false, message: 'Invalid role' });

        const user = await User.findByIdAndUpdate(id, { role }, { new: true }).select('-password');
        if(!user) return res.status(404).json({ success: false, message: 'User not found' });

        res.status(200).json({ success: true, user });
    } catch (error) {
        console.log('Error in setUserRole', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// List all users newest first.
export const listUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ createdAt: -1 });
        res.status(200).json({ success: true, users });
    } catch (error) {
        console.log('Error in listUsers', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
