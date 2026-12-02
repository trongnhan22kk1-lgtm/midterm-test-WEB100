import mongoose from 'mongoose';

const postSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: [true, 'userId là bắt buộc'],
    },
    content: {
      type: String,
      required: [true, 'content là bắt buộc'],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Post', postSchema);