// User model: stores account info, auth tokens, roles, and history.
import mongoose from "mongoose";

// A schema is a blueprint describing the shape of user documents.
const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    role: {
        type: String,
        enum: ["user", "admin"],
        default: "user"
    },
    lastLogin: {
        type: Date,
        default: Date.now
    },
    isVerified: {
        type: Boolean,
        default: false
    },
    resetPasswordToken: String,
    resetPasswordExpiresAt: Date,
    verificationToken: String,
    verificationTokenExpiresAt: Date,
    profilePicture: {
        type: String,
        default: ""
    },
    passwordHistory: {
        type: [String],
        default: []
    },
    // Pending email change workflow fields
    pendingEmail: {
        type: String,
        default: null
    },
    emailChangeToken: {
        type: String,
        default: null
    },
    emailChangeTokenExpiresAt: {
        type: Date,
        default: null
    }
},
{timestamps: true});

export const User = mongoose.model("User", userSchema);

// Because i aded "timestamps: true", ceateat and updateat fields
// will be automatically added into the document 



