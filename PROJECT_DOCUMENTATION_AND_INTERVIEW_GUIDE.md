# 🎯 PrepAI - Technical Architecture & Complete Project Masterclass

> **Project Reference & Interview Mastery Guide**  
> **Target Role:** Full-Stack Software Engineer / AI Application Engineer  
> **Tech Stack:** MERN (MongoDB, Express.js, React 18, Node.js) + Groq (Llama 3.1 8B & Llama 3.3 70B) + Vite + Tailwind CSS v4

---

## 📋 Table of Contents
1. [Executive Summary & Project Vision](#1-executive-summary--project-vision)
2. [High-Level Architecture & System Design](#2-high-level-architecture--system-design)
3. [Comprehensive Technology Stack & Libraries](#3-comprehensive-technology-stack--libraries)
   - [Backend Architecture & Dependencies](#31-backend-architecture--dependencies)
   - [Frontend Architecture & Dependencies](#32-frontend-architecture--dependencies)
4. [Database Architecture & Schema Design](#4-database-architecture--schema-design)
   - [User Schema](#41-user-schema)
   - [Session & Question Schemas](#42-session--question-schemas)
   - [Question Cache Schema](#43-question-cache-schema)
   - [Resume & ATS Schema](#44-resume--ats-schema)
   - [Career Assistant & Activity Log Schemas](#45-career-assistant--activity-log-schemas)
5. [Advanced Engineering Techniques & AI System Design](#5-advanced-engineering-techniques--ai-system-design)
   - [Keep-Alive Socket Connection Reuse](#51-keep-alive-socket-connection-reuse)
   - [Dynamic Intelligent Model Routing](#52-dynamic-intelligent-model-routing)
   - [Multi-Tier Caching Pipeline](#53-multi-tier-caching-pipeline)
   - [Deterministic Fast-Path for MCQs](#54-deterministic-fast-path-for-mcqs)
   - [Server-Sent Events (SSE) Streaming for AI Tutoring](#55-server-sent-events-sse-streaming-for-ai-tutoring)
   - [Robust Fault-Tolerant JSON Parsing](#56-robust-fault-tolerant-json-parsing)
   - [Chat History Pruning & Summarization](#57-chat-history-pruning--summarization)
6. [Resume ATS Extraction & Analysis Engine](#6-resume-ats-extraction--analysis-engine)
7. [Dynamic Career Assistant & Adaptive Roadmaps](#7-dynamic-career-assistant--adaptive-roadmaps)
8. [Authentication, Authorization & Security Architecture](#8-authentication-authorization--security-architecture)
9. [Complete REST API Reference](#9-complete-rest-api-reference)
10. [Frontend Architecture & Component Hierarchy](#10-frontend-architecture--component-hierarchy)
11. [Masterclass: Interviewer Readiness & Answering Guide](#11-masterclass-interviewer-readiness--answering-guide)
    - [The 60-Second Elevator Pitch](#111-the-60-second-elevator-pitch)
    - [The 3-Minute Architectural Deep Dive](#112-the-3-minute-architectural-deep-dive)
    - [Top 20 Interview Questions with Winning Model Answers](#113-top-20-interview-questions-with-winning-model-answers)

---

## 1. Executive Summary & Project Vision

**PrepAI** is an enterprise-grade, full-stack technical interview preparation and career acceleration platform. While most interview preparation tools focus strictly on static flashcards or generic question banks, PrepAI provides an adaptive, real-world simulation of technical interviews.

### Core Value Propositions:
1. **Multi-Modal Technical Interviews:** Dynamic evaluation across **5 distinct question archetypes**:
   - Multiple Choice Questions (MCQ) for rapid concept validation.
   - Descriptive / Conceptual Questions for deep theoretical understanding.
   - Coding Workspace for algorithm implementation.
   - Debugging Challenges for real-world defect resolution.
   - Scenario-based System Design Questions for architectural evaluation.
2. **Ultra-Low-Latency AI Pipeline:** Powered by Groq's custom LPU (Language Processing Unit) inference engine, delivering **300–800 tokens/second** using Meta's **Llama 3.1 8B Instant** and **Llama 3.3 70B Versatile** models.
3. **Token-by-Token Streaming AI Tutor:** Leverages **Server-Sent Events (SSE)** to stream real-time Socratic feedback and code explanations directly to the candidate without UI lag.
4. **In-Memory Resume ATS Analyzer:** Binary buffer extraction of candidate PDF resumes (via Multer and `pdf-parse`) evaluated against target job descriptions for match scores, missing keywords, and contextual coaching.
5. **Adaptive Career Roadmaps:** Synthesizes cumulative mock interview performance, error flags, and score trends into 7-day study calendars and revision roadmaps with conversational refinement.
6. **Enterprise Analytics & Audit Logging:** Measures MCQ accuracy, coding accuracy, topic mastery indexes, and a 7-day velocity timeline chart.

---

## 2. High-Level Architecture & System Design

The application implements a decoupled, modern Single-Page Application (SPA) architecture communicating with a RESTful Express.js micro-service backend, complemented by an asynchronous streaming channel for AI feedback.

```
+-----------------------------------------------------------------------------------+
|                            CLIENT TIER (React 18 + Vite)                          |
|  - Protected Routing (React Router v7)      - Context API (Auth & Session State)  |
|  - Tailwind CSS v4 Dark Glassmorphism       - Axios Interceptors (JWT Bearer)     |
|  - EventSource / ReadableStream (SSE AI)    - Hot Toast Alerts & Lucide Icons     |
+------------------------------------------+----------------------------------------+
                                           | HTTP / REST & SSE Stream
                                           v
+-----------------------------------------------------------------------------------+
|                        BACKEND TIER (Node.js + Express.js)                        |
|  - Controllers: Auth, Session, Resume, Career, Dashboard                          |
|  - Security & Auth: JWT Verification, bcryptjs hashing, express-validator         |
|  - In-Memory TTL Cache (5-min / 1-hr expiry) & HTTPS Socket Pool (keep-alive: 64) |
|  - Streaming Engine: Server-Sent Events (SSE) text/event-stream                   |
|  - File Pipeline: Multer (MemoryStorage) -> pdf-parse (Buffer to Raw Text)        |
+---------------------+---------------------------------------+---------------------+
                      |                                       |
                      v                                       v
+------------------------------------+   +------------------------------------------+
|       DATABASE TIER (MongoDB)      |   |            AI INFERENCE (Groq)           |
|  - Users (hashed credentials)      |   |  - Llama 3.1 8B Instant (Simple / MCQ)   |
|  - Sessions (Q&A array, feedback)  |   |  - Llama 3.3 70B Versatile (Complex/Plan)|
|  - QuestionCache (subject indexed) |   |  - LPUs delivering 300-800 tokens/sec    |
|  - Resumes (ATS scores, keywords)  |   |  - Streaming completions via API         |
|  - CareerAssistant & ActivityLogs  |   +------------------------------------------+
+------------------------------------+
```

> 💡 **Architectural Note:** Why Decoupled SPA over Server-Side Rendering (Next.js)?  
> The decoupled architecture isolates presentation concerns from computationally heavy AI workflows. The React SPA runs entirely in the candidate's browser with sub-second client-side routing, optimistic UI updates, and local state management. The Express API scales independently and communicates via lightweight JSON contracts and streaming SSE buffers.

---

## 3. Comprehensive Technology Stack & Libraries

### 3.1 Backend Architecture & Dependencies

| Library / Module | Version | Purpose & Architectural Rationale |
| :--- | :--- | :--- |
| `express` | `^4.18.2` | Minimalist web framework for Node.js. Manages HTTP routing, middleware pipeline, CORS negotiation, and streaming response headers. |
| `mongoose` | `^8.0.3` | Object Data Modeling (ODM) library for MongoDB. Enforces schema validation, relationship modeling, nested document arrays, and pre-save hooks. |
| `groq-sdk` | `^1.3.0` | Official SDK for Groq Cloud. Communicates with Groq's custom Language Processing Units (LPUs) executing Meta Llama 3 models at record inference speeds (<500ms TTFT). |
| `jsonwebtoken` | `^9.0.2` | Implements stateless authentication using JSON Web Tokens (JWT). Signs user ID into cryptographically secured tokens with a 7-day expiration lifespan. |
| `bcryptjs` | `^2.4.3` | Secure password hashing algorithm implementing salted one-way key derivation (Blowfish cipher), protecting passwords against rainbow table and brute-force attacks. |
| `multer` | `^2.2.0` | Middleware for handling `multipart/form-data`. Configured in memory-storage mode so uploaded PDF resumes are parsed directly from RAM buffers without risking disk I/O leaks. |
| `pdf-parse` | `^2.4.5` | Pure JavaScript binary parser that reads raw PDF file buffers and extracts plain text content for resume ATS keyword evaluation. |
| `express-validator` | `^7.0.1` | Declarative schema-based input sanitizer and validator. Validates request body fields (email formats, password lengths) before reaching controller business logic. |
| `cors` | `^2.8.5` | Cross-Origin Resource Sharing middleware enabling secure cross-domain requests between the Vite client (port 5173) and Express backend (port 5000). |
| `dotenv` | `^16.3.1` | Loads environmental secrets (database URIs, API keys, JWT secrets) from `.env` files into `process.env` without committing secrets to source control. |
| `nodemon` | `^3.0.2` | Developer tooling that automatically restarts the Node.js server upon detecting file modifications in the backend codebase. |

---

### 3.2 Frontend Architecture & Dependencies

| Library / Module | Version | Purpose & Architectural Rationale |
| :--- | :--- | :--- |
| `react` | `^18.3.1` | Modern UI library utilizing Concurrent Mode, declarative component hierarchies, fiber reconciliation, and stateful hooks (`useState`, `useEffect`, `useContext`). |
| `react-dom` | `^18.3.1` | Renders React virtual DOM components into the browser's Document Object Model. |
| `vite` | `^8.1.0` | Next-generation frontend build tool leveraging native ES Modules in development for sub-100ms Hot Module Replacement (HMR) and optimized Rollup bundling. |
| `tailwindcss` | `^4.3.1` | Utility-first CSS framework (v4 engine) enabling highly responsive, custom dark-mode glassmorphic aesthetics without runtime CSS-in-JS overhead. |
| `react-router-dom` | `^7.18.0` | Client-side routing engine enabling seamless page navigation without full browser reloads, dynamic URL parameters, and declarative Protected Routes. |
| `axios` | `^1.18.1` | Promise-based HTTP client with request and response interceptors that automatically attach JWT authorization headers and standardize error responses. |
| `lucide-react` | `^1.21.0` | Crisp, tree-shakable SVG icon library delivering visual clarity across dashboards, question cards, and status tags. |
| `react-hot-toast` | `^2.6.0` | Lightweight, customizable notifications library delivering non-intrusive feedback for actions like login, answer submissions, and pin updates. |

---

## 4. Database Architecture & Schema Design

MongoDB was selected due to its flexible document model, which maps naturally to nested interview sessions, variable Q&A structures, and polymorphic question types.

### 4.1 User Schema (`models/User.js`)
- **Fields:** `name` (String, trimmed), `email` (String, unique, indexed, lowercase), `password` (String, hashed with bcrypt), `createdAt`, `updatedAt`.
- **Pre-Save Hook:** Intercepts `user.save()` calls; if the password field is modified, it generates a salt with 10 rounds and hashes the plain-text password before persisting.
- **Instance Method:** `comparePassword(candidatePassword)` uses `bcrypt.compare()` to verify candidate credentials against the stored hash.

### 4.2 Session Schema & Embedded Questions (`models/Session.js`)
A single `Session` document represents one complete interview run, containing an array of polymorphic question sub-documents:

```javascript
// Sub-schema: Question inside Session
const questionSchema = new mongoose.Schema({
  type: { 
    type: String, 
    enum: ['MCQ', 'Descriptive', 'Coding', 'Debugging', 'Scenario-based'], 
    required: true 
  },
  questionText: { type: String, required: true },
  options: [{ type: String }],         // Array of 4 strings for MCQ
  codeTemplate: { type: String },      // Starting code for Coding/Debugging
  userAnswer: { type: String },        // The candidate's submitted answer
  isAnswered: { type: Boolean, default: false },
  aiScore: { type: Number, default: 0 }, // 0 to 10 scale
  aiFeedback: {
    strengths: String,
    errors: String,
    idealAnswer: String,
    suggestions: String
  },
  keyPoints: [{ type: String }],
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  isPinned: { type: Boolean, default: false },
  aiChat: [{
    role: { type: String, enum: ['user', 'assistant', 'system'] },
    content: String
  }]
});
```

- **Session Fields:** `userId` (ObjectId referencing User), `jobRole`, `techStack`, `experience`, `totalQuestions`, `status` (`pending` | `completed`), `overallScore`, `mcqAccuracy`, `codingAccuracy`.

### 4.3 Question Cache Schema (`models/QuestionCache.js`)
To prevent redundant LLM calls and guarantee sub-100ms session creation for recurring topics:
- `subject`: String, indexed (`index: true`) for fast B-tree lookups.
- `questionText`: String, unique (`unique: true`) to prevent duplicate question entries.
- Stores `type`, `options`, `codeTemplate`, `idealAnswer`, `keyPoints`, and `difficulty`.

### 4.4 Resume Schema (`models/Resume.js`)
Stores parsed resume metadata, ATS matching metrics, and conversational follow-up history:
- `userId` (ObjectId ref User), `filename`, `extractedText`, `jobDescription`.
- `atsScore` (0–100), `matchScore` (0–100), `missingKeywords` ([String]), `missingSkills` ([String]), `projectSuggestions` ([String]), `certificationSuggestions` ([String]).
- `chatHistory`: Embedded array of `{ role, content, timestamp }` providing conversational memory locked to the resume context.

### 4.5 CareerAssistant & ActivityLog Schemas
- **CareerAssistant (`models/CareerAssistant.js`):** 1-to-1 unique mapping per user (`userId` unique: true). Persists `studyRoadmap`, `interviewRoadmap`, `weeklyLearningPlan`, `projectIdeas`, `revisionSuggestions`, and `personalizedAdvice`.
- **ActivityLog (`models/ActivityLog.js`):** Audit trail documenting user actions with fields: `userId`, `action` (`login` | `interview_creation` | `question_attempt` | `coding_submission` | `resume_upload` | `ai_request`), `details`, `createdAt`. Used to compute the 7-day activity velocity chart.

---

## 5. Advanced Engineering Techniques & AI System Design

### 5.1 Keep-Alive Socket Connection Reuse
Creating a new TLS/TCP handshake for every outbound HTTPS request to an AI provider adds 150–300ms of latency per call. In `services/aiService.js`, a dedicated Node.js `https.Agent` is instantiated:

```javascript
const https = require('https');
const keepAliveAgent = new https.Agent({
  keepAlive: true,        // Reuses existing TCP sockets
  maxSockets: 64,         // Max concurrent sockets per host
  keepAliveMsecs: 1000,   // Keep socket open between calls
});

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 3,          // Exponential backoff
  timeout: 10000,         // 10-second circuit-break timeout
  httpAgent: keepAliveAgent
});
```

### 5.2 Dynamic Intelligent Model Routing
Rather than utilizing a single monolithic model for all tasks, PrepAI dynamically routes requests based on task complexity, balancing latency, throughput, and reasoning depth:
- **Llama 3.1 8B Instant (`FAST_MODEL`):** Utilized for quick evaluation tasks, short conversational follow-ups, and junior-level assessments. Yields blazing inference speeds (<300ms TTFT).
- **Llama 3.3 70B Versatile (`COMPLEX_MODEL`):** Automatically selected when the tech stack involves `system design`, `architecture`, `debugging`, `refactoring`, or when the candidate has 5+ years experience. Delivers superior reasoning for complex rubric scoring and career roadmaps.

### 5.3 Multi-Tier Caching Pipeline
PrepAI implements a 2-tier caching hierarchy:
- **Tier 1 - In-Memory TTL Cache (`MemoryCache`):** Key-value store with millisecond access times. Caches identical question-answer evaluations (30-min TTL), resume scans (1-hr TTL), and career roadmaps (2-hr TTL).
- **Tier 2 - Database Question Cache (`QuestionCache`):** Persistent MongoDB collection indexed by subject. When creating an interview, the system queries the cache first. If 5 questions are requested and 3 exist, it fetches 3 from the DB instantly and queries the LLM only for the remaining 2, then inserts the new 2 back into the cache.

### 5.4 Deterministic Fast-Path for MCQs
For MCQ questions, evaluating an answer via an LLM call wastes API tokens and introduces 500–1500ms of unnecessary latency. PrepAI intercepts MCQ submissions in `evaluateAnswer()`:

```javascript
if (questionType === 'MCQ') {
  const isCorrect = userAnswer.trim().toLowerCase() === idealAnswer.trim().toLowerCase();
  const score = isCorrect ? 10.0 : 0.0;
  return {
    score,
    strengths: isCorrect ? 'Correct option selected.' : 'Incorrect option selected.',
    errors: isCorrect ? 'None.' : `Selected: "${userAnswer}". Correct: "${idealAnswer}".`,
    suggestions: isCorrect ? 'Perfect score!' : 'Review the concept material.',
    idealAnswer
  };
}
```
This guarantees **0ms latency evaluation** and **100% mathematical grading accuracy** for MCQs.

### 5.5 Server-Sent Events (SSE) Streaming for AI Tutoring
For follow-up tutor questions, waiting for a full 500-token LLM generation takes 2–4 seconds. PrepAI implements Server-Sent Events (SSE) streaming directly to the client:

```javascript
res.setHeader('Content-Type', 'text/event-stream');
res.setHeader('Cache-Control', 'no-cache');
res.setHeader('Connection', 'keep-alive');

const stream = await generateFollowUpChatStream(question, answer, chatHistory);
for await (const chunk of stream) {
  const token = chunk.choices[0]?.delta?.content || '';
  if (token) {
    res.write(`data: ${JSON.stringify({ token })}

`);
  }
}
res.write('data: [DONE]

');
res.end();
```

### 5.6 Robust Fault-Tolerant JSON Parsing (`safeParseJSON`)
LLMs frequently enclose JSON in markdown code fences (` ```json ... ``` `) or include raw unescaped newlines inside strings. In `aiService.js`, `safeParseJSON()` scrubs markdown delimiters, isolates valid brackets/braces, and escapes raw linebreaks inside JSON strings before calling `JSON.parse()`. This completely eliminates JSON syntax crashes.

### 5.7 Chat History Pruning & Summarization (`pruneChatHistory`)
To prevent context window bloat and escalating token costs during prolonged follow-up sessions, `pruneChatHistory()` retains the 6 most recent messages verbatim, while summarizing all older messages into a compact system summary prompt.

---

## 6. Resume ATS Extraction & Analysis Engine

The resume parsing pipeline enables end-to-end resume evaluation without persisting files to disk:
1. **Memory Storage Upload:** The client sends a `multipart/form-data` POST request. Multer's `memoryStorage` holds the PDF in `req.file.buffer`.
2. **Binary Buffer Extraction:** `pdf-parse` reads the buffer in RAM and extracts clean UTF-8 text strings.
3. **Semantic AI Assessment:** The extracted text is injected alongside the target Job Description into Llama 3.3 70B.
4. **Metric Scoring:** The LLM outputs an ATS Compatibility Score (0–100), Job Match Score (0–100), Missing Keywords, Missing Technical Skills, Recommended Portfolio Projects, and Certifications.
5. **Context-Locked AI Advisor:** The candidate can chat directly with an AI coach whose system prompt is locked specifically to their resume text.

---

## 7. Dynamic Career Assistant & Adaptive Roadmaps

Rather than providing generic roadmaps, PrepAI analyzes the candidate's actual interview performance:
1. **History Aggregation:** Compiles all previous session scores, question types attempted, and specific error feedback flagged by the AI evaluator.
2. **Comprehensive Roadmap Generation:** Generates a milestone-based Study Roadmap, an Interview Milestones Roadmap, a 7-Day Weekly Calendar, and Revision Suggestions.
3. **Conversational Plan Refinement:** The user can provide feedback (e.g. *"I only have 5 hours a week"* or *"Focus more on Kubernetes"*), and `refineCareerPlan()` dynamically updates the existing plan while preserving completed milestones.

---

## 8. Authentication, Authorization & Security Architecture

- **Stateless JWT Authentication:** Users receive a signed JWT upon login/register. The token contains the user's MongoDB ObjectId and is signed with a secret key.
- **bcryptjs Password Hashing:** Uses 10 salt rounds to hash passwords before storing them in MongoDB. Plain-text passwords never touch the database.
- **Auth Middleware (`authMiddleware.js`):** Intercepts incoming requests on protected routes, validates the `Authorization: Bearer <token>` header, decodes the user ID, verifies the user exists in MongoDB, and attaches `req.user`.
- **Axios Request Interceptor (`api.js`):** The client automatically attaches `localStorage.getItem('token')` to every outgoing HTTP request header.
- **Client-Side Protected Route (`ProtectedRoute.jsx`):** Verifies authentication state from `AuthContext`; if unauthenticated, redirects immediately to `/login`.

---

## 9. Complete REST API Reference

| HTTP Method | Endpoint | Auth Required | Description & Payload |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | No | Registers a user. Body: `{ name, email, password }`. |
| `POST` | `/api/auth/login` | No | Authenticates user and returns JWT token and user profile. |
| `GET` | `/api/auth/me` | Yes | Returns current authenticated user details. |
| `PUT` | `/api/auth/profile` | Yes | Updates username, email, or password. |
| `GET` | `/api/auth/logs` | Yes | Retrieves chronological audit activity logs for the user. |
| `GET` | `/api/sessions` | Yes | Lists all interview sessions for the logged-in user. |
| `POST` | `/api/sessions` | Yes | Creates interview. Body: `{ jobRole, techStack, experience, totalQuestions }`. |
| `GET` | `/api/sessions/:id` | Yes | Retrieves complete session details including questions, answers, and scores. |
| `DELETE` | `/api/sessions/:id` | Yes | Deletes an interview session. |
| `PUT` | `/api/sessions/:id/questions/:qIndex/submit` | Yes | Submits answer for grading. Body: `{ answer }`. |
| `PATCH` | `/api/sessions/:id/questions/:qIndex/pin` | Yes | Toggles pinned status of a question. |
| `POST` | `/api/sessions/:id/questions/:qIndex/chat` | Yes | SSE stream for follow-up AI tutoring on a question. |
| `POST` | `/api/resume/upload` | Yes | Uploads PDF resume (multipart/form-data) and returns ATS metrics. |
| `GET` | `/api/resume/latest` | Yes | Retrieves the user's most recent resume analysis. |
| `POST` | `/api/resume/chat` | Yes | Conversational AI advice locked to the candidate's resume. |
| `GET` | `/api/career` | Yes | Fetches or generates personalized career and study roadmaps. |
| `POST` | `/api/career/refine` | Yes | Refines existing roadmap based on user feedback. Body: `{ feedback }`. |
| `GET` | `/api/dashboard` | Yes | Aggregates analytics: total sessions, accuracies, topic strengths, 7-day chart. |

---

## 10. Frontend Architecture & Component Hierarchy

- **Context Architecture (`AuthContext.jsx`):** Provides global authentication state (`user`, `token`, `login`, `logout`) across the entire component tree.
- **Navigation & Layout:**
  - `SidebarLayout.jsx`: Persistent collapsible navigation sidebar with active route highlights.
  - `Navbar.jsx`: Top navigation header with user profile badge and quick actions.
  - `ProtectedRoute.jsx`: Higher-Order Component preventing unauthenticated access to private views.
- **Key Pages:**
  - `DashboardPage.jsx`: Main telemetry hub featuring stats cards, accuracy donuts, topic strength chips, and 7-day activity chart.
  - `InterviewPage.jsx`: Live interview execution environment with question navigation, Monaco-style coding workspace, and SSE AI streaming tutor.
  - `ReviewPage.jsx`: Post-session scorecard featuring AI feedback rubrics, ideal answers, and pin toggles.
  - `ResumePage.jsx` & `ResumeUploadPage.jsx`: Resume ATS scorecards, missing skill alerts, and context-locked AI chat.
  - `CareerPage.jsx`: Interactive career roadmap and weekly study plan viewer with conversational refinement.

---

## 11. Masterclass: Interviewer Readiness & Answering Guide

### 11.1 The 60-Second Elevator Pitch
> *"PrepAI is a full-stack technical interview preparation platform I built using the MERN stack and Groq's high-speed LPU inference engine. Unlike generic flashcard apps, PrepAI simulates real technical interviews across 5 distinct archetypes—from MCQs to coding and system design.*
>
> *To make the system production-grade, I focused heavily on latency and reliability: I implemented keep-alive socket connection pooling, a two-tier caching architecture combining in-memory TTL caching with persistent MongoDB question caching, and a deterministic fast-path for MCQ grading. I also integrated Server-Sent Events for token-by-token streaming AI tutoring, an in-memory PDF parsing pipeline for resume ATS matching, and an adaptive career roadmap generator that learns from a candidate's historical interview mistakes.*
>
> *The entire application is secured with stateless JWT authentication, protected routes, and bcrypt hashing, styled with Tailwind CSS v4 for a seamless dark glassmorphism experience."*

---

### 11.2 The 3-Minute Architectural Deep Dive
> *"When designing PrepAI, my primary architectural objective was decoupling compute-intensive AI operations from the user experience while maintaining sub-second UI responsiveness.*
>
> *On the frontend, I chose React 18 with Vite and Tailwind CSS v4. The SPA handles routing via React Router v7 and communicates with the backend through Axios with interceptors that manage JWT bearer authentication. To deliver immediate feedback during AI tutoring, I avoided polling and implemented Server-Sent Events (SSE), allowing tokens to stream into the UI as soon as Groq's LPUs generate them.*
>
> *On the backend, I built a modular Express.js service backed by MongoDB. Because interview sessions contain polymorphic questions—varying between multiple choice options, coding templates, and rubric evaluations—MongoDB's document model was an ideal fit, allowing us to embed question sub-documents directly within the session schema.*
>
> *For the AI pipeline, I integrated Groq's SDK running Meta Llama 3.1 8B Instant and Llama 3.3 70B Versatile. I built intelligent model routing: simple evaluations use Llama 8B for speed (<300ms), while complex system design scenarios route to Llama 70B. To minimize API overhead, I engineered a multi-tier caching system: an in-memory TTL cache for identical requests, a MongoDB Question Cache indexed by subject, and a deterministic code path that evaluates MCQs locally without hitting the LLM at all.*
>
> *For the resume feature, I used Multer memory storage and pdf-parse to extract text directly from RAM buffers, preventing unneeded disk I/O. The parsed text is evaluated against active job descriptions to compute ATS match scores and power a context-locked conversational career coach.*
>
> *In summary, the platform combines modern full-stack patterns with real-world AI optimization techniques to deliver a resilient, high-performance product."*

---

### 11.3 Top 20 Interview Questions with Winning Model Answers

#### Q1: Why did you choose the MERN stack instead of Next.js or Python (FastAPI)?
**Model Answer:**  
*"I chose a decoupled MERN architecture to clearly separate presentation from heavy AI operations. With React 18 on the frontend and Express on the backend, the client remains an ultra-responsive Single-Page Application with zero-latency client-side routing. On the backend, Node.js excels at asynchronous I/O and handling concurrent streaming connections like Server-Sent Events (SSE). While Python is popular for AI model training, for LLM API orchestration, Node's non-blocking event loop provides higher I/O throughput with lower memory overhead. A decoupled backend also means the API can easily serve mobile apps or third-party webhooks in the future."*

#### Q2: How do you prevent and handle LLM hallucinations and inconsistent JSON output?
**Model Answer:**  
*"I tackled this with three defense layers:  
1. **Prompt Engineering:** I instruct the model to respond strictly as a raw JSON array or object, without markdown formatting, and provide exact schema keys.  
2. **Custom `safeParseJSON` Parser:** LLMs frequently wrap responses in markdown fences like ` ```json ` or include raw unescaped newlines inside strings. My `safeParseJSON` utility isolates valid bracket/brace boundaries and escapes raw line breaks before parsing.  
3. **Defensive Fallback Normalization:** After parsing, the code validates required fields. If the LLM omits a difficulty or feedback field, default values are applied. If the entire call fails, graceful catch blocks return a structured fallback response rather than crashing the server."*

#### Q3: Why did you use Server-Sent Events (SSE) instead of WebSockets for AI chat streaming?
**Model Answer:**  
*"WebSockets provide full-duplex bi-directional communication, which is essential for collaborative editing or multiplayer gaming. However, AI chat streaming is inherently mono-directional: the client sends a single prompt, and the server streams back tokens until completion. SSE operates over standard HTTP, supports HTTP/2 multiplexing out of the box, handles auto-reconnection natively, has lower connection overhead, and easily passes through corporate firewalls and proxies without complex WebSocket handshake upgrades."*

#### Q4: How did you optimize the latency of your AI requests?
**Model Answer:**  
*"I implemented a four-tier latency optimization strategy:  
1. **Keep-Alive Socket Pooling:** Using Node.js `https.Agent` with `keepAlive: true` and `maxSockets: 64` to avoid TLS handshake renegotiation on every call, saving ~200ms per request.  
2. **Groq LPU Inference:** Groq's LPUs provide generation speeds of 300–800 tokens/second, dropping time-to-first-token (TTFT) below 500ms.  
3. **Intelligent Model Routing:** Routing simple tasks to Llama 3.1 8B Instant and complex system design tasks to Llama 3.3 70B Versatile.  
4. **Multi-Tier Caching:** Checking in-memory TTL cache and MongoDB QuestionCache before invoking the LLM, achieving sub-millisecond responses for cached questions."*

#### Q5: Why did you choose MongoDB over a Relational Database like PostgreSQL?
**Model Answer:**  
*"In technical interviews, question structures vary drastically—MCQs require an options array, coding questions require a code template, and system design questions require scenario prompts. MongoDB's document model allows natural embedding of polymorphic question sub-documents inside the Session collection without requiring complex joins across multiple normalized tables. It also allows storing rich AI evaluation rubrics, resume chat histories, and career roadmaps directly within the user's domain documents."*

#### Q6: How does the PDF resume upload work without saving files to the server's disk?
**Model Answer:**  
*"Saving user uploads to local disk creates security risks, disk exhaustion issues, and fails in containerized serverless deployments. I configured Multer with `multer.memoryStorage()`, which holds the uploaded PDF in RAM as a Buffer. Then `pdf-parse` inspects the buffer directly to extract text. Once parsed, the raw text is sent to the AI service and stored in MongoDB, while the buffer is automatically garbage-collected from RAM."*

#### Q7: How is authentication handled, and how are routes secured on frontend and backend?
**Model Answer:**  
*"On the backend, user passwords are encrypted using bcryptjs with 10 salt rounds before saving. When logging in, the server issues a signed JWT containing the user ID with a 7-day expiration. Protected Express routes use `authMiddleware`, which validates the `Authorization: Bearer <token>` header using `jsonwebtoken`. On the frontend, Axios request interceptors automatically inject this token into every outgoing API call, and React Router wraps private views in a `ProtectedRoute` component that checks `AuthContext` and redirects unauthenticated users to `/login`."*

#### Q8: What is your deterministic fast-path for MCQ evaluation?
**Model Answer:**  
*"For multiple choice questions, passing the user's selected choice to an LLM introduces 1–2 seconds of latency and costs API tokens for a binary equality check. In `evaluateAnswer()`, I inspect the question type: if it is 'MCQ', the backend performs a direct string comparison between the user's answer and the ideal answer. If they match, a score of 10 is awarded instantly; otherwise 0. This guarantees zero-latency, 100% deterministic accuracy."*

#### Q9: How does the Career Assistant generate personalized roadmaps?
**Model Answer:**  
*"When a user requests a career roadmap, the backend queries the Session collection for that user and compiles an aggregated performance profile: how many mock interviews they have taken, their overall average score, their weakest technical areas, and specific errors flagged by the AI. This historical context is fed into Llama 3.3 70B, which returns structured JSON containing a study roadmap, weekly schedule, project ideas, and revision advice tailored to their exact weaknesses."*

#### Q10: How does the Career Plan Refinement feature work?
**Model Answer:**  
*"Instead of wiping out a user's roadmap when they ask for changes, the `refineCareerPlanController` fetches the existing roadmap document, combines it with the user's past interview errors and their new natural language feedback (e.g. 'Shift focus to AWS and Docker'), and prompts Llama 3.3 70B to reconstruct the plan while preserving previous context."*

#### Q11: How do you prevent context window overflow in the AI follow-up chat?
**Model Answer:**  
*"I implemented a `pruneChatHistory` utility. If a conversation exceeds 6 messages, it takes all messages prior to the last 6 and summarizes them into a compact system summary prompt. The 6 most recent messages are passed verbatim. This maintains conversational continuity while keeping prompt token counts low and predictable."*

#### Q12: How does the dashboard calculate topic strengths and weaknesses?
**Model Answer:**  
*"In `dashboardController.js`, the backend aggregates all completed user sessions, grouping them by `jobRole` / `techStack`. It computes the average score for each topic. Topics with an average score of 7.0 or higher are categorized as 'Strongest Topics', while those below 7.0 are marked as 'Weakest Topics'. The dashboard then dynamically generates actionable recommendations targeting those weaker areas."*

#### Q13: What happens if a user submits a PDF resume that is a scanned image with no text?
**Model Answer:**  
*"`pdf-parse` will extract an empty string. The backend detects that `extractedText.trim()` is empty and returns a 400 Bad Request with a clear message: 'Could not extract text from PDF. Ensure it is not a scanned image.' This protects against sending blank payloads to the LLM."*

#### Q14: How are question difficulty levels handled?
**Model Answer:**  
*"During question generation, the prompt requests difficulty tags ('Easy', 'Medium', 'Hard'). If a candidate selects 5+ years of experience, the backend routes to Llama 3.3 70B and biases questions toward senior-level concepts like distributed caching, concurrency, and architecture trade-offs."*

#### Q15: How are pinned questions implemented?
**Model Answer:**  
*"The question schema has an `isPinned` boolean flag. When a candidate clicks the pin icon during an interview or review, a PATCH request toggles `session.questions[qIndex].isPinned` in MongoDB. This enables candidates to filter and bookmark high-value questions for targeted revision before their actual interview."*

#### Q16: How do Axios interceptors enhance the frontend architecture?
**Model Answer:**  
*"Rather than manually retrieving the JWT token and attaching headers in every component, an Axios request interceptor in `api.js` reads the token from localStorage once and injects it into every outgoing request. A response interceptor also captures global 401 Unauthorized responses to automatically log out expired sessions and redirect the user to login."*

#### Q17: If this app scaled to 500,000 active users, what would be the primary bottlenecks and solutions?
**Model Answer:**  
*"The primary bottlenecks would be:  
1. **Database read/write contention:** Solution: Introduce Redis for in-memory caching and session management; implement read replicas for MongoDB.  
2. **AI API rate limits:** Solution: Use a queue system (BullMQ / RabbitMQ) to smooth out bursty generation requests, and distribute load across multiple LLM providers.  
3. **PDF parsing memory usage:** Solution: Offload PDF text extraction to a serverless worker (AWS Lambda) so heavy document parsing doesn't consume main API server RAM."*

#### Q18: How do you prevent NoSQL injection attacks in MongoDB?
**Model Answer:**  
*"I sanitize and validate all user inputs with `express-validator` before they reach database queries. Furthermore, queries use strict Mongoose schema typing and avoid passing raw, unescaped request objects directly into MongoDB query operators (`$gt`, `$ne`, `$where`)."*

#### Q19: How did you implement dark mode glassmorphism in Tailwind CSS v4?
**Model Answer:**  
*"Tailwind CSS v4's new CSS variable theming was used with backdrop-blur utilities, subtle translucent borders (`border-white/10`), and layered gradient backgrounds (`bg-slate-900/80`). This creates depth without heavy asset loading or UI lag."*

#### Q20: What is the single biggest engineering takeaway from building this project?
**Model Answer:**  
*"My biggest takeaway was that integrating generative AI into production is 20% prompt engineering and 80% traditional systems engineering: connection pooling, defensive JSON sanitization, multi-tier caching, streaming protocols, and handling edge cases gracefully. The user experience is defined by speed and reliability, not just the model's intelligence."*

---
