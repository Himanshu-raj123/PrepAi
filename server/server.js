// Load environment variables first, before anything else
require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');

// Connect to MongoDB database
connectDB();

// ─────────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 Server running on port ${PORT}`);
  console.log(`📡 API URL: http://localhost:${PORT}/api`);
  console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}\n`);
});
