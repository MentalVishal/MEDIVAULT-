const router = require("express").Router();
const { asyncH, httpError } = require("../middleware/auth");
const Feedback = require("../models/Feedback");
const { sendMail } = require("../services/mailer");

router.post(
  "/",
  asyncH(async (req, res) => {
    const { name, email, message } = req.body;
    if (!name || !email || !message)
      throw httpError(400, "Name, email and message are required");

    // Save first, so the message is never lost even if email fails
    await Feedback.create({ name, email, message });

    // Optional email copy to the owner (logs to console when SMTP is not set)
    sendMail({
      to: process.env.SMTP_USER || "support@medivault.app",
      subject: `MediVault feedback from ${name}`,
      text: `${email}\n\n${message}`,
    });

    res.status(201).json({ message: "Thanks, we received your message." });
  }),
);

module.exports = router;
