// Authentication controller: signup, login, email / password flows.
import bcryptjs from "bcryptjs";
import crypto from "crypto";

import { User } from "../models/user.model.js";
import { generateTokenAndSetCookie } from "../utils/generateTokenAndSetCookie.js";
import { sendVerificationEmail } from "../mailtrap/emails.js";
import { sendWelcomeEmail } from "../mailtrap/emails.js";
import { sendPasswordResetEmail } from "../mailtrap/emails.js";

// Create a new user and send them a verification code.
export const signup = async (req, res) => {
    const {email, password, name} = req.body;

    try {
        if(!email || !password || !name) {
            throw new Error("All fields are required");
        }

        const userAlreadyExists = await User.findOne({ email });
        if (userAlreadyExists) {
            return res.status(400).json({success: false, message: "User already exists"});
        }
        // If the user enters a pssword such as 123456, it is going to make it unreadeable. Ex, $_123#$%
        const hashedPassword = await bcryptjs.hash(password, 10);
        const verificationToken = Math.floor(100000 + Math.random() * 900000).toString();

        const user = new User({
            email,
            password: hashedPassword,
            name, 
            verificationToken,
            verificationTokenExpiresAt: Date.now() + 24 * 60 * 60 * 1000 // 24 hour
        });

        await user.save();

        await sendVerificationEmail(user.email,verificationToken);

        res.status(201).json({
            success: true,
            message: "User created successfully",
            user: {
                ...user._doc,
                password: undefined,
            }
        });

    } catch (error) {
        res.status(400).json({success: false, message: error.message});
    }
};

// Confirm user's email using 6‑digit code.
export const verifyEmail = async (req, res) => {
    const {code} = req.body;
    try {
        const user = await User.findOne( {
            verificationToken: code,
            verificationTokenExpiresAt: { $gt: Date.now() }
        });

        if(!user) {
            return res.status(400).json({success: false, message: "Invalid or expired verification code"})
        }

        user.isVerified = true;
        user.verificationToken = undefined;
        user.verificationTokenExpiresAt = undefined;
        await user.save();

        // Send welcome email (non-blocking, don't wait for it)
        sendWelcomeEmail(user.email, user.name).catch(err => 
            console.log("Welcome email failed but verification succeeded:", err)
        );

        res.status(200).json({
            success: true,
            message: "Email verified successfully",
            user: {
                ...user._doc,
                password: undefined,
            },
        });

    } catch (error) {
        console.log("error in verfyEmail", error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Validate credentials, issue JWT cookie.
export const login = async (req, res) => {
    const { email, password } = req.body;
    try {
        const user = await User.findOne({ email });
        if(!user) {
            return res.status(400).json({ 
                success: false,
                message: "Invalid credentials" 
            });
        }
        const isPasswordValid = await bcryptjs.compare(password, user.password);
        if(!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: "Invalid credentials"
            });
        }

        if(!user.isVerified) {
            return res.status(400).json({
                success: false,
                message: "Please verify your email before logging in"
            });
        }

        generateTokenAndSetCookie(res, user._id);

        user.lastLogin = new Date();
        await user.save();

        res.status(200).json({
            success: true,
            message: "Logged in successfully",
            user: {
                ...user._doc,
                password: undefined
            },
        });
    } catch (error) {
        console.log("Errr in login ", error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Clear auth cookie.
export const logout = async (req, res) => {
    res.clearCookie("token");
    res.status(200).json({ success: true, message: "Logged out successfully" });
};

// Generate a one‑time reset code and email it.
export const forgotPassword = async (req, res) => {
    const { email } = req.body;
    try {
        const user = await User.findOne({ email });

        if(!user){
            return res.status(400).json({
                success: false,
                message: "User not found"
            });
        }

        // Generate reset code (6 digits)
        const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
        const resetTokenExpiresAt = Date.now() + 1 * 60 * 60 * 1000; // 1 hour

        user.resetPasswordToken = resetCode;
        user.resetPasswordExpiresAt = resetTokenExpiresAt;

        await user.save();

        // send email with code
        await sendPasswordResetEmail(user.email, resetCode);

        res.status(200).json({
            success: true,
            message: "Password reset code sent to your email"
        });
    } catch (error) {
        console.log("Error in forgotPassword ", error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Check if provided reset code is still valid.
export const verifyResetCode = async (req, res) => {
    const { code } = req.body;
    try {
        const user = await User.findOne({
            resetPasswordToken: code,
            resetPasswordExpiresAt: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                success: false,
                message: "Invalid or expired reset code"
            });
        }

        res.status(200).json({
            success: true,
            message: "Reset code verified successfully"
        });
    } catch (error) {
        console.log("Error in verifyResetCode", error);
        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
};

// Replace password ensuring no reuse of last 5.
export const resetPassword = async (req, res) => {
    try {
        const { code, password } = req.body;

        const user = await User.findOne({
            resetPasswordToken: code,
            resetPasswordExpiresAt: { $gt: Date.now() },
        });

        if(!user){
            return res.status(400).json({
                success: false,
                message: "Invalid or expired reset code"
            });
        }

        // Check if new password matches current password
        const isSamePassword = await bcryptjs.compare(password, user.password);
        if(isSamePassword){
            return res.status(400).json({
                success: false,
                message: "New password cannot be the same as your current password"
            });
        }

        // Check if new password matches any previous passwords (last 5)
        const passwordHistory = user.passwordHistory || [];
        for (const oldHashedPassword of passwordHistory) {
            const matchesOldPassword = await bcryptjs.compare(password, oldHashedPassword);
            if (matchesOldPassword) {
                return res.status(400).json({
                    success: false,
                    message: "You cannot reuse a previous password"
                });
            }
        }

        // Add current password to history before updating
        const updatedHistory = [user.password, ...passwordHistory].slice(0, 5); // Keep last 5 passwords

        // Update password
        const hashedPassword = await bcryptjs.hash(password, 10);

        user.password = hashedPassword;
        user.passwordHistory = updatedHistory;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpiresAt = undefined;
        await user.save();

        // Do not send a password reset success email per requirement

        res.status(200).json({
            success: true,
            message: "Password reset successful"
        });
    } catch (error)  {
        console.log("Errorin resetPassword", error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Return current authenticated user (minus password).
export const checkAuth = async (req, res) => {
    try {
        const user = await User.findById(req.userId).select("-password");
        if(!user) {
            return res.status(400).json({
                success: false,
                message: "User not found"
            });
        }

        res.status(200).json({
            success: true, user
        });
    } catch (error) {
        console.log("Error in checkAuth", error);
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};