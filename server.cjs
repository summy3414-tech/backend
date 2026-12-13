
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
  }

res.json({ success: true, message: "Form bhej diya!" });

sendBrevo(process.env.EMAIL_USER, "New Form Submitted", `<p>Naam: ${name}<br>Phone: ${phone}<br>Email: ${email}<br>Message: ${message}</p>`);
sendBrevo(email, "Thank You! I got your message", `<p>Namaste ${name}! I Got Your Message.</p>`);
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
