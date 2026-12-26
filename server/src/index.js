import mongoose from 'mongoose';
import app from './app.js';
import { env } from './config/env.js';

try {
  await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
  console.log('Connected to MongoDB');
} catch (err) {
  console.error(`Could not connect to MongoDB at the address in MONGO_URI: ${err.message}`);
  console.error('Is MongoDB running? Check MONGO_URI in server/.env.');
  process.exit(1);
}

app.listen(env.port, () => {
  console.log(`HireLane API listening on http://localhost:${env.port}`);
});
