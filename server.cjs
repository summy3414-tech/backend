require('dotenv').config();
const express = require('express');
const nodemailer = require('nodemailer');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// 1. MONGODB CONNECT - Ye naya joda hai
mongoose.connect(process.env.MONGO_URL)
.then(() => console.log('MongoDB Connect Ho Gaya!'))
.catch(err => console.log('MongoDB Error:', err));

// 2. DATABASE MODEL - Tere Form ke hisab se - name, phone, email, message
const Contact = mongoose.model("Contact", {
  name: String,
  phone: String,
  email: String,
  message: String,
  date: { type: Date, default: Date.now }
});

app.post('/send-form', async (req, res) => {
  const { name, phone, email, message } = req.body;

  // 3. DATABASE ME SAVE - Ye 2 line nayi jodi hai
  try {
    const newContact = new Contact({ name, phone, email, message });
    await newContact.save();
    console.log('Database me Save Ho Gaya!');
  } catch (err) {
    console.log('Database Save Error:', err);
  }

  let transporter = nodemailer.createTransport({
    host:'smtp.gmail.com',
    port:587,
    secure:false,
    requireTLS:true,
    connectionTimeout: 10000,
    greetingTimeout :10000,
    socketTimeout :10000,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  let mailOptions = {
    from: process.env.EMAIL_USER,
    to: process.env.EMAIL_USER,
    replyTo: email,
    subject: `Atma Website se naya message - ${name}`,
    text: `Naam: ${name}\nPhone: ${phone}\nEmail: ${email}\nMessage: ${message}`
  };

  // Brevo se Email
const sendBrevo = async (to, subject, html) => {
  await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      sender: { email: process.env.EMAIL_USER },
      to: [{ email: to }],
      subject: subject,
      htmlContent: html
    })
  }).catch(e => console.log("Brevo fail:", e.message));
};

sendBrevo(process.env.EMAIL_USER, "New Form Aaya Hai", `<p>Naam: ${name}<br>Phone: ${phone}<br>Message: ${message}</p>`);
sendBrevo(email, "Thank You! Aapka Message Mil Gaya", `<p>Namaste ${name}! Aapka Message mil gaya hai.</p>`
});res.json({ success: true, message: "Form bhej diya!" });


// 4. ADMIN PANEL KE LIYE - Saara Data Bhejne Wala Route
app.get('/api/contacts', async (req, res) => {
  const all = await Contact.find().sort({ date: -1 });
  res.json(all);
});

// 5. DELETE KARNE KE LIYE
app.delete('/api/contacts/:id', async (req, res) => {
  await Contact.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});
// Admin Login API
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;

  const ADMIN_USER = process.env.ADMIN_USER;
  const ADMIN_PASS = process.env.ADMIN_PASS;

  if (username === ADMIN_USER && password === ADMIN_PASS) {
    res.json({ success: true });
  } else {
    res.json({ success: false });
  }
});

app.listen(process.env.PORT || 5000, () => {
  console.log('Backend chal gaya - Port 5000');
});
