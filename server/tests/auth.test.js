const request = require('supertest');
const app = require('../app');
const User = require('../models/User');
const { logActivity } = require('../utils/activityTracker');

// Mock dependencies
jest.mock('../models/User');
jest.mock('../utils/activityTracker');

// Set up JWT_SECRET for test environment if not defined
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key';

describe('Auth Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/health', () => {
    it('should return health status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('Interview Prep API is running!');
    });
  });

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const mockUserData = {
        _id: 'mock_user_id_123',
        name: 'John Doe',
        email: 'john@example.com',
        createdAt: new Date().toISOString()
      };

      // Mock finding no existing user and creating a new user
      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue(mockUserData);
      logActivity.mockResolvedValue(true);

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toEqual(201);
      expect(res.body.success).toBe(true);
      expect(res.body.user.name).toBe('John Doe');
      expect(res.body.token).toBeDefined();
      expect(User.findOne).toHaveBeenCalledWith({ email: 'john@example.com' });
      expect(User.create).toHaveBeenCalledWith({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      });
    });

    it('should return 400 if validation fails (e.g. invalid email)', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'invalid-email',
          password: 'password123'
        });

      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('valid email');
    });

    it('should return 400 if user email already exists', async () => {
      User.findOne.mockResolvedValue({ _id: 'some_existing_id', email: 'john@example.com' });

      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'John Doe',
          email: 'john@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toEqual(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('An account with this email already exists');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should log in a user successfully', async () => {
      const mockUser = {
        _id: 'mock_user_id_123',
        name: 'John Doe',
        email: 'john@example.com',
        comparePassword: jest.fn().mockResolvedValue(true)
      };

      User.findOne.mockResolvedValue(mockUser);
      logActivity.mockResolvedValue(true);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toEqual(200);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(mockUser.comparePassword).toHaveBeenCalledWith('password123');
    });

    it('should return 401 if credentials are invalid (email not found)', async () => {
      User.findOne.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'notfound@example.com',
          password: 'password123'
        });

      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Invalid email or password');
    });

    it('should return 401 if password does not match', async () => {
      const mockUser = {
        _id: 'mock_user_id_123',
        name: 'John Doe',
        email: 'john@example.com',
        comparePassword: jest.fn().mockResolvedValue(false)
      };

      User.findOne.mockResolvedValue(mockUser);

      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'john@example.com',
          password: 'wrongpassword'
        });

      expect(res.statusCode).toEqual(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Invalid email or password');
    });
  });
});
