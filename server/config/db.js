const mongoose = require('mongoose');

const connectDB = async () => {
  const configuredUri = process.env.MONGO_URI;
  const uri =
    process.env.NODE_ENV === 'production'
      ? configuredUri
      : 'mongodb://127.0.0.1:27017/interviewprep';
  if (!uri) {
    throw new Error('MONGO_URI is not configured');
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
};

module.exports = connectDB;
