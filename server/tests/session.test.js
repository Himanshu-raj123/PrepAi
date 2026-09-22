const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const User = require('../models/User');
const Session = require('../models/Session');
const QuestionCache = require('../models/QuestionCache');
const { logActivity } = require('../utils/activityTracker');

// Mock dependencies
jest.mock('../models/User');
jest.mock('../models/Session');
jest.mock('../models/QuestionCache');
jest.mock('../utils/activityTracker');

// Mock external AI services
jest.mock('../services/aiService', () => ({
  generateQuestionsWithAnswers: jest.fn().mockResolvedValue([
    {
      type: 'mcq',
      questionText: 'What is React?',
      options: ['Library', 'Framework', 'Database', 'OS'],
      idealAnswer: 'Library',
      keyPoints: ['View library', 'Component-based'],
      difficulty: 'Easy'
    }
  ])
}));

// Set up JWT environment
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

describe('Session Endpoints', () => {
  let token;
  const mockUser = {
    _id: 'mock_user_id_123',
    name: 'John Doe',
    email: 'john@example.com'
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Generate valid test JWT token
    token = jwt.sign({ id: mockUser._id }, process.env.JWT_SECRET);
    
    // Mock the protect middleware DB fetch
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue(mockUser)
    });
  });

  describe('GET /api/sessions', () => {
    it('should block requests without authorization header', async () => {
      const res = await request(app).get('/api/sessions');
      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
    });

    it('should retrieve sessions for the logged-in user', async () => {
      const mockSessions = [
        { _id: 'session_1', jobRole: 'Frontend Dev', techStack: 'React' },
        { _id: 'session_2', jobRole: 'Backend Dev', techStack: 'Node' }
      ];

      // Mock Mongoose chaining find().sort().select()
      const mockFindChain = {
        sort: jest.fn().mockReturnThis(),
        select: jest.fn().mockResolvedValue(mockSessions)
      };
      Session.find.mockReturnValue(mockFindChain);

      const res = await request(app)
        .get('/api/sessions')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.sessions).toHaveLength(2);
      expect(Session.find).toHaveBeenCalledWith({ userId: mockUser._id });
    });
  });

  describe('POST /api/sessions', () => {
    it('should block creation without auth token', async () => {
      const res = await request(app).post('/api/sessions').send({});
      expect(res.statusCode).toEqual(401);
    });

    it('should validate required parameters', async () => {
      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({ jobRole: 'Frontend Dev' }); // missing experience, techStack, etc.

      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('All fields are required.');
    });

    it('should create session using cached questions if available', async () => {
      const mockQuestions = [
        {
          type: 'mcq',
          questionText: 'What is Virtual DOM?',
          options: ['A copy of DOM', 'Real DOM'],
          idealAnswer: 'A copy of DOM',
          keyPoints: ['in-memory representation'],
          difficulty: 'Easy'
        }
      ];

      // Mock cached check
      QuestionCache.find.mockReturnValue({
        limit: jest.fn().mockResolvedValue(mockQuestions)
      });

      // Mock creating a session in database
      Session.create.mockResolvedValue({
        _id: 'new_session_id',
        userId: mockUser._id,
        jobRole: 'Developer',
        techStack: 'React',
        questions: mockQuestions
      });

      const res = await request(app)
        .post('/api/sessions')
        .set('Authorization', `Bearer ${token}`)
        .send({
          jobRole: 'Developer',
          techStack: 'React',
          experience: 'Junior',
          totalQuestions: '1',
          description: 'A mock test session'
        });

      expect(res.statusCode).toEqual(201);
      expect(res.body.success).toBe(true);
      expect(res.body.session).toBeDefined();
      expect(res.body.session._id).toEqual('new_session_id');
      expect(QuestionCache.find).toHaveBeenCalled();
    });
  });
});
