import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { Booking, Review } from './models.js';
import routes from './routes/index.js';
import { errorHandler } from './middleware/error.js';

const { JWT_SECRET, MONGO_URI, PORT = 5000 } = process.env;
if (!JWT_SECRET || !MONGO_URI) throw new Error('Set JWT_SECRET and MONGO_URI in .env');

const app = express();
app.use(cors(), express.json());
app.use('/api', routes);
app.use(express.static(fileURLToPath(new URL('../frontend/dist', import.meta.url))));
app.use(errorHandler);

await mongoose.connect(MONGO_URI);
await Review.init();
await Booking.init();
app.listen(PORT, () => console.log(`API on ${PORT}`));
