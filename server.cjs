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
    service: 'gmail',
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

  try {
    await transporter.sendMail(mailOptions);
    let replyOptions = {
  from: process.env.EMAIL_USER,
  to: email,
  subject: 'Thank You! Aapka Message Mil Gaya',
  text: `Namaste ${name}! Aapka Message mil gaya hai. Hum jald hi aapko Call karenge. Thank You!`
};
await transporter.sendMail(replyOptions);
    res.json({ success: true, message: 'Message bhej diya bhai!' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: 'Error aa gaya, dobara try karo' });
  }
});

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
// Frontend ko Backend se chalao
app.use(express.static(path.join(__dirname, '../dist')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../dist', 'index.html'));
});
app.listen(process.env.PORT || 5000, () => {
  console.log('Backend chal gaya - Port 5000');
});
