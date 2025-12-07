// User profile controller: read/update current user.
import { User } from "../models/user.model.js";
import bcryptjs from 'bcryptjs';
import crypto from 'crypto';
import { sendEmailChangeVerification } from '../mailtrap/emails.js';

// Return current user (auth required).
export const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select('-password');
        if(!user) return res.status(404).json({ success: false, message: 'User not found' });
        res.status(200).json({ success: true, user });
    } catch (error) {
        console.log('Error in getMe', error);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

// Patch allowed fields for current user.
export const updateMe = async (req, res) => {
    try {
        const { name, email, password, profilePicture } = req.body;
        const userDoc = await User.findById(req.userId);
        if(!userDoc) return res.status(404).json({ success:false, message:'User not found' });

        // Prevent direct email change unless already pending and verified via token endpoint.
        if(email && email !== userDoc.email) {
            return res.status(400).json({ success:false, message:'Email change requires verification. Use the email change button.' });
        }

        if(name) userDoc.name = name;
        if(password) userDoc.password = await bcryptjs.hash(password, 10);
        if(profilePicture !== undefined) userDoc.profilePicture = profilePicture;

        const saved = await userDoc.save();
        const safe = saved.toObject();
        delete safe.password;
        res.status(200).json({ success:true, user: safe });
    } catch (error) {
        console.log('Error in updateMe', error);
        res.status(500).json({ success:false, message:'Server error' });
    }
};

// Request an email change: create token, send email to new address.
export const requestEmailChange = async (req, res) => {
    try {
        const { newEmail } = req.body;
        if(!newEmail) return res.status(400).json({ success:false, message:'New email required' });

        const currentUser = await User.findById(req.userId);
        if(!currentUser) return res.status(404).json({ success:false, message:'User not found' });
        if(newEmail === currentUser.email) return res.status(400).json({ success:false, message:'New email is same as current email' });

        // Ensure email not in use.
        const existing = await User.findOne({ email: newEmail });
        if(existing) return res.status(400).json({ success:false, message:'Email already in use' });

        const token = crypto.randomBytes(24).toString('hex');
        currentUser.pendingEmail = newEmail;
        currentUser.emailChangeToken = token;
        currentUser.emailChangeTokenExpiresAt = new Date(Date.now() + 60*60*1000); // 1h
        await currentUser.save();

        const verifyLink = `${process.env.BASE_URL || 'http://localhost:5000'}/api/users/change-email/verify?token=${token}`;
        // Send verification link to ORIGINAL (current) email, not the new one.
        await sendEmailChangeVerification(currentUser.email, newEmail, verifyLink);

        res.status(200).json({ success:true, message:'Verification email sent to your current email. Click the link there to confirm the change.' });
    } catch (error) {
        console.log('Error in requestEmailChange', error);
        res.status(500).json({ success:false, message:'Server error' });
    }
};

// Verify email change using token.
export const verifyEmailChange = async (req, res) => {
    try {
        const { token } = req.query;
        if(!token) return res.status(400).json({ success:false, message:'Token required' });

        const user = await User.findOne({ emailChangeToken: token });
        if(!user) return res.status(400).json({ success:false, message:'Invalid token' });
        if(!user.emailChangeTokenExpiresAt || user.emailChangeTokenExpiresAt < new Date()) {
            return res.status(400).json({ success:false, message:'Token expired' });
        }
        if(!user.pendingEmail) return res.status(400).json({ success:false, message:'No pending email change' });

        // Final uniqueness check in case race condition
        const taken = await User.findOne({ email: user.pendingEmail });
        if(taken) return res.status(400).json({ success:false, message:'Pending email already taken' });

        user.email = user.pendingEmail;
        user.pendingEmail = null;
        user.emailChangeToken = null;
        user.emailChangeTokenExpiresAt = null;
        await user.save();

        const safe = user.toObject();
        delete safe.password;

        // Decide whether to redirect back to account page or return JSON.
        const wantsJson = req.query.format === 'json' || req.query.noRedirect === '1' || (req.headers.accept && req.headers.accept.includes('application/json'));
        if(!wantsJson) {
            // Redirect to account page with success indicator.
            const frontendBase = process.env.FRONTEND_URL || '';
            // If FRONTEND_URL provided, ensure no trailing slash duplication.
            const accountPath = frontendBase.endsWith('/') ? `${frontendBase}account.html?emailChanged=1` : `${frontendBase}/account.html?emailChanged=1`;
            return res.redirect(303, accountPath);
        }
        res.status(200).json({ success:true, message:'Email changed successfully', user: safe });
    } catch (error) {
        console.log('Error in verifyEmailChange', error);
        res.status(500).json({ success:false, message:'Server error' });
    }
};
