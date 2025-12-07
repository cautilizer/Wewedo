// Middleware: ensures current user has admin role.
import { User } from "../models/user.model.js";

export const verifyAdmin = async (req, res, next) => {
    try {
        const user = await User.findById(req.userId);
        if(!user) return res.status(401).json({ success: false, message: "Unauthorized - user not found" });
        if(user.role !== 'admin') return res.status(403).json({ success: false, message: "Forbidden - admin only" });
        next();
    } catch (error) {
        console.log('Error in verifyAdmin', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};
