const jwt = require('jsonwebtoken');
const redisSingleton = require('../config/redisClientSingleton');
const User = require('../models/user.model');

module.exports = async function auth(req, res, next) {
  const authHeader = req.headers.authorization;
  if(!authHeader || !authHeader.startsWith('Bearer ')) return res.status(401).json({ message: 'No token provided' });
  const token = authHeader.split(' ')[1];
  const redisClient = redisSingleton.getClient();
  if(!redisClient) return res.status(500).json({ message: 'Redis client not initialized' });
  const blacklisted = await redisClient.get(`bl:${token}`);
  if(blacklisted) return res.status(401).json({ message: 'Token invalidated' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'supersecretkey');
    const user = await User.findById(payload.sub).select('-password');
    if(!user) return res.status(401).json({ message: 'User not found' });
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};
