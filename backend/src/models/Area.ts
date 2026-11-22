import mongoose from 'mongoose';

const schema = new mongoose.Schema({ nome: { type: String, required: true, trim: true, unique: true } });

export const Area = mongoose.model('Area', schema);
