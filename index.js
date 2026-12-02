import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

import User from './module/User.js';
import Post from './module/Post.js';
import { authenticateApiKey } from './middlewares/authMidleware.js';

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI;
const BCRYPT_SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;
const API_KEY_PREFIX = process.env.API_KEY_PREFIX || 'mern';

const app = express();
app.use(express.json());


mongoose
  .connect(MONGO_URI)
  .then(() => console.log('Đã kết nối MongoDB'))
  .catch((err) => console.error('Lỗi kết nối MongoDB:', err));


app.post('/users/register', async (req, res) => {
  try {
    const { userName, email, password } = req.body ?? {};

    if (!userName || !email || !password) {
      return res.status(400).json({ message: 'Vui lòng cung cấp đầy đủ userName, email và password!' });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'Email đã tồn tại trên hệ thống!' });
    }

    const salt = await bcrypt.genSalt(BCRYPT_SALT_ROUNDS);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = await User.create({
      userName,
      email,
      password: hashedPassword,
    });

    return res.status(201).json({
      message: 'Đăng ký thành công!',
      user: {
        _id: newUser._id,
        userName: newUser.userName,
        email: newUser.email,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Email đã tồn tại trên hệ thống!' });
    }
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Dữ liệu không hợp lệ!', error: error.message });
    }
    return res.status(500).json({ message: 'Lỗi server khi đăng ký', error: error.message });
  }
});


app.post('/users/login', async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (!email || !password) {
      return res.status(400).json({ message: 'Vui lòng nhập email và password!' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác!' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Email hoặc mật khẩu không chính xác!' });
    }


    const randomString = crypto.randomUUID();
    const apiKey = `${API_KEY_PREFIX}-$${user._id}$-$${user.email}$-$${randomString}$`;


    user.apiKey = apiKey;
    await user.save();

    return res.status(200).json({
      message: 'Đăng nhập thành công!',
      apiKey,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Lỗi server khi đăng nhập', error: error.message });
  }
});


app.post('/posts', authenticateApiKey, async (req, res) => {
  try {
    const { userId, content } = req.body ?? {};

    if (!userId || !content) {
      return res.status(400).json({ message: 'userId và content là bắt buộc!' });
    }


    if (req.user._id.toString() !== userId) {
      return res.status(403).json({ message: 'Bạn không có quyền tạo bài viết dưới danh nghĩa người dùng khác!' });
    }

    const newPost = await Post.create({
      userId,
      content,
    });

    return res.status(201).json({
      message: 'Tạo bài viết thành công!',
      post: newPost,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({ message: 'Dữ liệu bài viết không hợp lệ!', error: error.message });
    }
    return res.status(500).json({ message: 'Lỗi server khi tạo bài viết', error: error.message });
  }
});


app.put('/posts/:id', authenticateApiKey, async (req, res) => {
  try {
    const { id } = req.params;
    const { content } = req.body ?? {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'ID bài viết không hợp lệ!' });
    }

    if (!content) {
      return res.status(400).json({ message: 'Nội dung (content) cập nhật không được để trống!' });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({ message: 'Không tìm thấy bài viết!' });
    }

  
    if (post.userId !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Bạn không có quyền chỉnh sửa bài viết của người khác!' });
    }

    post.content = content;
    await post.save(); 

    return res.status(200).json({
      message: 'Cập nhật bài viết thành công!',
      post,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Lỗi server khi cập nhật bài viết', error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server đang chạy tại http://localhost:${PORT}`);
});