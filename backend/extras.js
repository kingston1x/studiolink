import multer from 'multer';
import { v2 as cloud } from 'cloudinary';
import nodemailer from 'nodemailer';
import { User } from './models.js';

export const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5e6 },
  fileFilter: (req, f, cb) => cb(null, /^(image|audio)\//.test(f.mimetype)) }).single('file');
// Reads CLOUDINARY_URL from the environment.
export const store = file => new Promise((ok, no) => cloud.uploader
  .upload_stream({ folder: 'studiolink', resource_type: 'auto' }, (e, r) => e ? no(e) : ok(r.secure_url))
  .end(file.buffer));

const mail = process.env.SMTP_URL && nodemailer.createTransport(process.env.SMTP_URL);
// An email failure must never undo a booking.
export async function notify(ids, text) {
  try {
    const users = await User.find({ _id: { $in: ids } });
    for (const u of users) {
      if (mail) await mail.sendMail({ from: process.env.MAIL_FROM, to: u.email, subject: 'StudioLink booking', text });
      else console.log('Email not set up:', text);
    }
  } catch (e) { console.error(e); }
}
