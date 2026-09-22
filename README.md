# 🎯 PrepAI - AI-Powered Interview Preparation App

A full-stack MERN application for AI-powered technical interview practice using Google Gemini.

## 🚀 Quick Start

### 1. Setup Environment Variables
Edit `server/.env` and fill in your keys:
```
PORT=5000
MONGO_URI=your_mongodb_atlas_uri
JWT_SECRET=any_random_secret_string
GEMINI_API_KEY=your_google_gemini_api_key
```

### 2. Get a FREE Gemini API Key
1. Go to https://aistudio.google.com/app/apikey
2. Click "Create API Key"
3. Copy and paste it into `server/.env`

### 3. Get MongoDB URI
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free cluster
3. Get your connection string and paste it in `server/.env`

### 4. Start the Backend
```bash
cd server
npm install
npm run dev
```

### 5. Start the Frontend (new terminal)
```bash
cd client
npm install
npm run dev
```

### 6. Open the App
Visit: http://localhost:5173

## 📁 Project Structure
```
interview-prep-app/
├── client/          → React + Vite + Tailwind CSS frontend
│   └── src/
│       ├── components/   → Navbar, ProtectedRoute
│       ├── context/      → AuthContext (global auth state)
│       ├── pages/        → Landing, Login, Register, Dashboard, Interview, Review
│       └── utils/        → api.js (Axios instance with JWT interceptor)
│
├── server/          → Node.js + Express backend
│   ├── config/      → MongoDB connection
│   ├── models/      → User.js, Session.js (Mongoose schemas)
│   ├── controllers/ → authController.js, sessionController.js
│   ├── routes/      → authRoutes.js, sessionRoutes.js
│   ├── middleware/  → authMiddleware.js (JWT verification)
│   ├── services/    → aiService.js (Google Gemini integration)
│   └── server.js    → Express app entry point
│
└── README.md
```

## 🔑 API Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | /api/auth/register | Register new user | ❌ |
| POST | /api/auth/login | Login, get JWT | ❌ |
| GET | /api/auth/me | Get current user | ✅ |
| GET | /api/sessions | Get all user sessions | ✅ |
| POST | /api/sessions | Create session + AI questions | ✅ |
| GET | /api/sessions/:id | Get single session | ✅ |
| DELETE | /api/sessions/:id | Delete session | ✅ |
| PUT | /api/sessions/:id/questions/:qIndex | Submit answer + AI evaluation | ✅ |

## 🛠️ Tech Stack
- **Frontend**: React 18, Vite, Tailwind CSS v4, Axios, React Router v6, React Hot Toast
- **Backend**: Node.js, Express.js, MongoDB, Mongoose
- **Auth**: JWT + bcryptjs
- **AI**: Google Gemini 1.5 Flash API
- **Validation**: express-validator
