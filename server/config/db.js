const mongoose = require('mongoose');

// Function to connect to MongoDB database
const connectDB = async () => {
  try {
    // Use env variable; dotenv quotes help with & in URI
    const uri = process.env.MONGO_URI || 
      'mongodb+srv://himanshu1242be23:47bdnH5lt84MdQld@cluster0.g4ydm.mongodb.net/interviewprep?retryWrites=true&w=majority&appName=Cluster0';

    const conn = await mongoose.connect(uri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.error('💡 Make sure your IP is whitelisted in MongoDB Atlas → Network Access');
    process.exit(1);
  }
};

module.exports = connectDB;
