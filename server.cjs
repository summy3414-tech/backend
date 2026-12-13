
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- DBMS / MongoDB ---
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("DB Connected!"))
  .catch(e => console.log("DB Fail:", e.message));

const Contact = mongoose.model("Contact", new mongoose.Schema({
  name: String,
  email: String,
  phone: String,
  message: String,
  date: { type: Date, default: Date.now }
}));

// --- Brevo Email ---
const sendBrevo = async (to, subject, html) => {
  try {
    await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        sender: { email: process.env.EMAIL_USER },
        to: [{ email: to }],
        subject: subject,
        htmlContent: html
      })
    });
    console.log("Email bheja:", to);
  } catch (e) {
    console.log("Brevo fail:", e.message);
  }
};

// --- Form Submit ---
app.post("/api/contact", async (req, res) => {
  const { name, email, phone, message } = req.body;

  try { await new Contact({ name, email, phone, message }).save(); console.log("DB me Save ho gaya"); } catch(e) { console.log("DB Save Fail:", e.message); }

  await sendBrevo(process.env.EMAIL_USER, "New Form Aaya Hai", `<p>Naam: ${name}<br>Phone: ${phone}<br>Email: ${email}<br>Message: ${message}</p>`);

  if (email) {
    await sendBrevo(email, "Thank You! Aapka Message Mil Gaya", `<p>Namaste ${name}! Aapka Message mil gaya hai. Hum jald hi aapko Call karenge.</p>`);
  }

  res.json({ success: true, message: "Form bhej diya!" });
});

// --- Admin Login ---
app.post("/api/admin-login", (req, res) => {
  const { username, password } = req.body;
  if (username === process.env.ADMIN_USER && password === process.env.ADMIN_PASS) {
    res.json({ success: true, message: "Login ho gaya!" });
  } else {
    res.json({ success: false, message: "Galat Username / Password!" });
  }
});

// --- Admin ko saare Form ---
app.get("/api/admin/contacts", async (req, res) => {
  const all = await Contact.find().sort({ date: -1 });
  res.json(all);
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log("Server chal raha hai:", PORT));