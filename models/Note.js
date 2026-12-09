import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    clientId: { type: String, index: true },
    title: { type: String, default: 'Untitled Note', trim: true },
    content: { type: String, default: '' },
    folder: { type: String, default: 'Personal', trim: true },
    tags: { type: [String], default: [] },
    isPinned: { type: Boolean, default: false },
    isFavorite: { type: Boolean, default: false },
    color: { type: String, default: 'default' }
  },
  { timestamps: true }
);

noteSchema.index({ title: 'text', content: 'text', tags: 'text' });

export default mongoose.model('Note', noteSchema);
