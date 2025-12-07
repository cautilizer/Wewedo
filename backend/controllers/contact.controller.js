// Contact form controller: forwards message to admin email.
import { sendContactEmail } from '../mailtrap/emails.js';

// Validate inputs and send email.
export const submitContactForm = async (req, res) => {
    try {
        const { name, email, message } = req.body;

        if (!name || !email || !message) {
            return res.status(400).json({ 
                success: false, 
                message: 'All fields are required' 
            });
        }

        // Send email to admin
        await sendContactEmail(name, email, message);

        res.status(200).json({ 
            success: true, 
            message: 'Your message has been sent successfully!' 
        });
    } catch (error) {
        console.error('Error in submitContactForm:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to send message. Please try again later.' 
        });
    }
};
