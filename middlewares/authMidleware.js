import User from '../module/User.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const authenticateApiKey = async (req, res, next) => {
  try {
    const { apiKey } = req.query;

    if (!apiKey) {
      return res.status(401).json({ message: 'Thiếu apiKey xác thực!' });
    }

    const prefix = escapeRegex(process.env.API_KEY_PREFIX || 'mern');
    const regex = new RegExp(`^${prefix}-\\$([^$]+)\\$-\\$([^$]+)\\$-\\$([^$]+)\\$$`);
    const match = apiKey.match(regex);

    if (!match) {
      return res.status(401).json({ message: 'Định dạng apiKey không hợp lệ!' });
    }

    const [, userId, email] = match;

    const user = await User.findById(userId);
    if (!user || user.email !== email || user.apiKey !== apiKey) {
      return res.status(401).json({ message: 'apiKey không hợp lệ hoặc đã hết hạn!' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Xác thực apiKey thất bại!', error: error.message });
  }
};