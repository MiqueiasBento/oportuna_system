import 'dotenv/config';
import mongoose from 'mongoose';
import { garantirCatalogo } from './seed/catalogo.js';

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI não definida');

try {
  await mongoose.connect(process.env.MONGODB_URI);
  await garantirCatalogo();
  console.log('Programas e áreas disponíveis');
} finally {
  await mongoose.disconnect();
}
