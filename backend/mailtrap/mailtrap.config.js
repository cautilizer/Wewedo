// Mailtrap configuration: test email delivery without sending real mail.
import { MailtrapClient } from "mailtrap";
import dotenv from "dotenv";

dotenv.config();

const TOKEN = process.env.MAILTRAP_TOKEN;

export const mailtrapClient = new MailtrapClient({ token: TOKEN });

export const sender = { email: "wewedo@demomailtrap.co", name: "Jessie" };
