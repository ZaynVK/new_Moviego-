import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { fileURLToPath } from "url";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });

const logMail = (message, details = {}) => {
  console.info(`[Gmail/Nodemailer] ${message}`, details);
};

const createTransporter = () => {
  const gmailUser = process.env.SENDER_EMAIL?.trim();
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.trim();

  if (!gmailUser || !gmailAppPassword) {
    throw new Error(
      "Gmail SMTP is not fully configured in environment variables. Set SENDER_EMAIL and GMAIL_APP_PASSWORD.",
    );
  }

  logMail("Creating Gmail SMTP transporter", {
    service: "gmail",
    gmailUserConfigured: Boolean(gmailUser),
  });

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: gmailUser,
      pass: gmailAppPassword,
    },
  });
};

const sendEmail = async ({ to, subject, body }) => {
  const senderEmail = process.env.SENDER_EMAIL?.trim();
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.trim();

  if (!senderEmail) {
    throw new Error("Gmail sender email is not configured in environment variables. Set SENDER_EMAIL.");
  }

  if (!gmailAppPassword) {
    throw new Error("Gmail app password is not configured in environment variables. Set GMAIL_APP_PASSWORD.");
  }

  if (!to) {
    throw new Error("Recipient email is required.");
  }

  if (!subject) {
    throw new Error("Email subject is required.");
  }

  if (!body) {
    throw new Error("Email body is required.");
  }

  try {
    logMail("Preparing email send", {
      to,
      subject,
      senderEmail,
      replyTo: senderEmail,
      bodyLength: typeof body === "string" ? body.length : 0,
    });

    const transporter = createTransporter();

    logMail("Verifying SMTP transport");
    await transporter.verify();
    logMail("SMTP transport verified");

    const response = await transporter.sendMail({
      from: `"MovieGo+" <${senderEmail}>`,
      replyTo: senderEmail,
      to,
      subject,
      html: body,
    });

    logMail("Email sent successfully", {
      messageId: response.messageId,
      accepted: response.accepted,
      rejected: response.rejected,
      response: response.response,
    });

    return response;
  } catch (error) {
    console.error("[Gmail/Nodemailer] Email send failed:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      code: error?.code,
      responseCode: error?.responseCode,
      response: error?.response,
      command: error?.command,
    });
    throw error;
  }
};

export default sendEmail;
