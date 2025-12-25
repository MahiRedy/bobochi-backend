const nodemailer = require("nodemailer");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const transporter = nodemailer.createTransport({
  host: process.env.AWS_SES_HOST,
  port: process.env.AWS_SES_PORT,
  secure: true, // true for port 465, false for 587
  auth: {
    user: process.env.AWS_SES_USER,
    pass: process.env.AWS_SES_PASS,
  },
});

/**
 * Send an email using an HTML template
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} templateName - HTML template filename (without .html extension)
 * @param {object} replacements - Key-value pairs to replace placeholders in the template
 */
const sendEmail = async (to, subject, templateName, replacements = {}) => {
  try {
    const templatePath = path.join(__dirname, "mails", `${templateName}.html`);
    console.log("templatePath", templatePath);
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Email template '${templateName}' not found.`);
    }

    let htmlTemplate = fs.readFileSync(templatePath, "utf8");

    // Replace placeholders with actual values
    Object.keys(replacements).forEach((key) => {
      htmlTemplate = htmlTemplate.replace(
        new RegExp(`{{${key}}}`, "g"),
        replacements[key]
      );
    });

    const mailOptions = {
      from: `"Bobochi" <${process.env.FROM_EMAIL}>`,
      to,
      subject,
      html: htmlTemplate,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Email sent successfully:", info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Error sending email:", error);
    return { success: false, error: error.message };
  }
};

module.exports = sendEmail;
