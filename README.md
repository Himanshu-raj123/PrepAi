# 🎯 PrepAI - AI-Powered Interview Preparation App

A full-stack MERN application for AI-powered technical interview practice using Groq.

## 🚀 Quick Start

### 1. Setup Environment Variables
Copy `server/.env.example` to `server/.env`, then set your MongoDB URI, JWT secret, and Groq API key. The Groq model defaults below were verified for this project; change them only if your Groq account uses different model IDs.
```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret
GROQ_API_KEY=your_groq_api_key
GROQ_FAST_MODEL=openai/gpt-oss-20b
GROQ_COMPLEX_MODEL=openai/gpt-oss-120b
GROQ_TIMEOUT_MS=60000
GROQ_MAX_RETRIES=2
# Optional: only set this if your network administrator provides a trusted PEM certificate.
GROQ_CA_CERT_PATH=
CLIENT_URL=http://localhost:5173
```

Copy `client/.env.example` to `client/.env` if your API URL differs from the local default:
```
VITE_API_BASE_URL=http://localhost:5000/api
```

`GROQ_API_KEY` is a server-side secret. Do not put it in `client/.env` or commit it.

If the backend reports `SELF_SIGNED_CERT_IN_CHAIN`, ask your network administrator for the approved HTTPS-inspection **root CA in PEM format**, save it locally, then set `GROQ_CA_CERT_PATH` to its absolute path (for example `C:/Certificates/organization-root-ca.pem`). Restart the backend after changing it. Never disable TLS certificate validation or use a certificate from an untrusted source. If the certificate is trusted but your network blocks `api.groq.com`, the administrator must also allow outbound HTTPS to that host.

### 2. Get a Groq API Key
1. Create an API key in your Groq account.
2. Set `GROQ_API_KEY` in `server/.env`.
3. Ensure your network allows HTTPS requests to `api.groq.com`.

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
│   ├── services/    → aiService.js (Groq integration)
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
