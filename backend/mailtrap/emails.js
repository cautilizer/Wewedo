// Outbound email helpers using Mailtrap sandbox.
import { mailtrapClient, sender } from "./mailtrap.config.js";
import { PASSWORD_RESET_REQUEST_TEMPLATE, VERIFICATION_EMAIL_TEMPLATE, WELCOME_EMAIL_TEMPLATE, CONTACT_FORM_TEMPLATE, EMAIL_CHANGE_VERIFICATION_TEMPLATE } from "./emailTemplates.js";

export const sendVerificationEmail = async (email, verificationToken) => {
    const recipient = [{ email }];

    try {
        const response = await mailtrapClient.send({
            from: sender,
            to: recipient,
            subject: "Verify your email",
            html: VERIFICATION_EMAIL_TEMPLATE.replace("{verificationCode}", verificationToken),
            category: "Email Verification"
        });

        console.log("Email sent successfully", response);
    } catch (error) {
        console.error(`Error sending verification`, error);

        throw new Error(`Error sending vericiation email: ${error}`);

    }
};

export const sendWelcomeEmail = async (email, name) => {
    const recipient = [{ email }];

    try {
        const response = await mailtrapClient.send({
            from: sender,
            to: recipient,
            subject: "Welcome to Wewedo!",
            html: WELCOME_EMAIL_TEMPLATE.replace("{name}", name),
            category: "Welcome Email"
        });

        console.log("Welcome email sent successfully", response);
    } catch (error) {
        console.error(`Error sending welcome email`, error);

        throw new Error(`Error sending welcome email: ${error}`);
    }
};

export const sendPasswordResetEmail = async (email, resetCode) => {
    const recipient = [{ email }];

    try {
        const response = await mailtrapClient.send({
            from: sender,
            to: recipient,
            subject: "Reset your password",
            html: PASSWORD_RESET_REQUEST_TEMPLATE.replace("{resetCode}", resetCode),
            category: "Password Reset",
        });
        
        console.log("Password reset email sent successfully", response);
    } catch (error) {
        console.error(`Error sending password reset email`, error);

        throw new Error(`Error sending password reset email: ${error}`);
    }
};

export const sendResetSuccessEmail = async (email) => {
    const recipient = [{ email }];

    try {
        const response = await mailtrapClient.send({
            from: sender,
            to: recipient,
            subject: "Password Reset Successful",
            html: PASSWORD_RESET_REQUEST_TEMPLATE,
            category: "Password Reset",
        });

        console.log("Password reset email sent successfully", response);
    } catch (error) {
        console.error(`Error sending password reset success email`, error);

        throw new Error(`Error sending password reset success email: ${error}`);
    }
}

export const sendContactEmail = async (name, email, message) => {
    // Get admin email from environment variable
    const adminEmail = process.env.ADMIN_EMAIL || 'your-email@example.com';
    const recipient = [{ email: adminEmail }];

    try {
        const response = await mailtrapClient.send({
            from: sender,
            to: recipient,
            subject: `New Contact Form Message from ${name}`,
            html: CONTACT_FORM_TEMPLATE
                .replace("{name}", name)
                .replace(/{email}/g, email)
                .replace("{message}", message),
            category: "Contact Form",
        });

        console.log("Contact email sent successfully", response);
    } catch (error) {
        console.error(`Error sending contact email`, error);

        throw new Error(`Error sending contact email: ${error}`);
    }
}

export const sendEmailChangeVerification = async (recipientEmail, pendingEmail, verifyLink) => {
    const recipient = [{ email: recipientEmail }];
    try {
        const response = await mailtrapClient.send({
            from: sender,
            to: recipient,
            subject: "Confirm email change request",
            html: EMAIL_CHANGE_VERIFICATION_TEMPLATE
                .replace("{pendingEmail}", pendingEmail)
                .replace("{verifyLink}", verifyLink),
            category: "Email Change"
        });
        console.log("Email change verification sent", response);
    } catch (error) {
        console.error("Error sending email change verification", error);
        throw new Error(`Error sending email change verification: ${error}`);
    }
};