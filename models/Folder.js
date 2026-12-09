import mongoose from 'mongoose';

const folderSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    color: { type: String, default: '#6366f1' }
  },
  { timestamps: true }
);

export default mongoose.model('Folder', folderSchema);
