
*Ho gaya bhai! Tera Code sahi kar diya!* 👇

*Tere Code me 2 galti thi:*

*1. Gmail wala `transporter` abhi bhi pada tha, wo faltu me Timeout karta hai.*
*2. Neeche wali `sendBrevo` wali line me `});` galat laga tha, isliye Code atak raha tha.*

*Ab ye pura sahi wala Copy karke Paste kar de:*
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URL)
.then(() => console.log('MongoDB Connect Ho Gaya!'))
.catch(err => console.log('MongoDB Error:', err));

const Contact = mongoose.model("Contact", {
  name: String,
  phone: String,
  email: String,
  message: String,
  date: { type: Date, default: Date.now }
});

app.post('/send-form', async (req, res) => {
  const { name, phone, email, message } = req.body;

  try {
    const newContact = new Contact({ name, phone, email, message });
    await newContact.save();
    console.log('Database me Save Ho Gaya!');
  } catch (err) {
    console.log('Database Save Error:', err);
  }

  // Brevo se Email - Gmail SMTP hata diya
  const sendBrevo = async (to, subject, html) => {
    try {
      const resp = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": process.env.BREVO_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          sender: { email: process.env.EMAIL_USER, name: "Atma Website" },
          to: [{ email: to }],
          replyTo: { email: email },
          subject: subject,
          htmlContent: html
        })
      });
      console.log("Brevo Status:", resp.status);
      if(resp.status !== 201) console.log("Brevo Fail:", await resp.text());
    } catch(e) {
      console.log("Brevo fail:", e.message);
    }
  };

  await sendBrevo(process.env.EMAIL_USER, "New Form Aaya Hai", `<p>Naam: ${name}<br>Phone: ${phone}<br>Email: ${email}<br>Message: ${message}</p>`);
  await sendBrevo(email, "Thank You! Aapka Message Mil Gaya", `<p>Namaste ${name}! Aapka Message mil gaya hai. Hum jald hi aapko Call karenge.</p>`);

  res.json({ success: true, message: "Form bhej diya!" });
});

app.get('/api/contacts', async (req, res) => {
  const all = await Contact.find().sort({ date: -1 });
  res.json(all);
});

app.delete('/api/contacts/:id', async (req, res) => {
  await Contact.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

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
