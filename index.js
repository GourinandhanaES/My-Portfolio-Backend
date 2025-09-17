require("dotenv").config();
const express = require("express");
const nodemailer = require("nodemailer");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { isEmail, escape } = require("validator");

const app = express();

// Security + JSON parsing
app.use(helmet());
app.use(express.json({ limit: "10kb" }));

// CORS – only your frontend allowed
app.use(cors({
  origin: process.env.FRONTEND_URL || "*"
}));

// Limit requests (anti-spam)
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 8
});
app.use("/api/", limiter);

// Nodemailer setup
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

transporter.verify((err, success) => {
  if (err) console.warn("Email transport error:", err.message);
  else console.log("Mail server ready");
});

// API route
app.post("/api/contact", async (req, res) => {
  try {
    const { name, email, website, message, budget } = req.body || {};

    if (!name || !email || !message) {
      return res.status(400).json({ success: false, error: "Name, email and message are required." });
    }
    if (!isEmail(email)) {
      return res.status(400).json({ success: false, error: "Invalid email." });
    }

    const mailOptions = {
      from: `"${escape(name)}" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_TO,
      subject: `Portfolio Contact - ${escape(name)}`,
      text: `Name: ${name}\nEmail: ${email}\nWebsite: ${website || "-"}\nBudget: ${budget || "-"}\n\nMessage:\n${message}`,
      html: `
        <h2>New Portfolio Message</h2>
        <p><strong>Name:</strong> ${escape(name)}</p>
        <p><strong>Email:</strong> ${escape(email)}</p>
        <hr/>
        <p>${escape(message)}</p>
      `
    };

    await transporter.sendMail(mailOptions);
    res.json({ success: true });
  } catch (err) {
    console.error("Send mail error:", err);
    res.status(500).json({ success: false, error: "Server error" });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running at http://localhost:${PORT}`));
