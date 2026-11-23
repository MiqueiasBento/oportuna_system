import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { iniciarRotinas } from './jobs/prazos.js';

const porta = Number(process.env.PORT ?? 3000);
const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error('Variável MONGODB_URI não definida. Copie o .env.example para .env.');
  process.exit(1);
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  console.log('MongoDB conectado');
} catch (erro) {
  console.error('Falha ao conectar no MongoDB:', erro instanceof Error ? erro.message : erro);
  process.exit(1);
}

const servidor = createApp().listen(porta, () => {
  console.log(`API em http://localhost:${porta}`);
});
const pararRotinas = iniciarRotinas();

async function encerrar() {
  console.log('Encerrando...');
  pararRotinas();
  servidor.close();
  await mongoose.disconnect();
  process.exit(0);
}

process.on('SIGTERM', encerrar);
process.on('SIGINT', encerrar);
