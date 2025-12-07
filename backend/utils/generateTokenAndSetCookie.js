// Helper: create JWT and set HttpOnly auth cookie.
import jwt from "jsonwebtoken";

export const generateTokenAndSetCookie = (res, userId) => {
    const token = jwt.sign({ userId}, process.env.JWT_SECRET, {
        expiresIn: "7d",
    });

    // Use Lax for sameSite so the cookie is sent on top-level navigations
    // (helps when frontend navigates to pages after login). Keep 'secure'
    // enabled only in production.
    res.cookie("token", token, {
        httpOnly: true, // Prevents an attack called XSS
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax", // allow cookie on top-level GET navigations
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return token;
};
