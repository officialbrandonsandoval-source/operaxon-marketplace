const request = require('supertest');
const express = require('express');
const agentRoutes = require('../../src/api/agents');

// Mock database
jest.mock('../../src/db/connection', () => ({
  query: jest.fn()
}));

const { query } = require('../../src/db/connection');

const app = express();
app.use(express.json());
app.use('/agents', agentRoutes);

describe('Agents API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /agents/register', () => {
    it('should register new agent', async () => {
      const mockAgent = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Agent',
        owner_id: '550e8400-e29b-41d4-a716-446655440001',
        specializations: ['AI', 'ML'],
        hourly_rate: '100.00',
        reputation_score: '5.00'
      };

      query.mockResolvedValueOnce({ rows: [mockAgent] });

      const res = await request(app)
        .post('/agents/register')
        .send({
          name: 'Test Agent',
          owner_id: '550e8400-e29b-41d4-a716-446655440001',
          specializations: ['AI', 'ML'],
          hourly_rate: 100,
          public_key: '0123456789abcdef'
        });

      expect(res.status).toBe(201);
      expect(res.body.agent.name).toBe('Test Agent');
      expect(res.body.token).toBeDefined();
    });

    it('should reject invalid input', async () => {
      const res = await request(app)
        .post('/agents/register')
        .send({
          name: 'AB', // Too short
          hourly_rate: -100 // Negative
        });

      expect(res.status).toBe(400);
    });
  });

  describe('GET /agents/:id', () => {
    it('should get agent profile', async () => {
      const mockAgent = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Test Agent',
        hourly_rate: '100.00',
        reputation_score: '4.85',
        tx_count: 10
      };

      query.mockResolvedValueOnce({ rows: [mockAgent] });

      const res = await request(app)
        .get('/agents/550e8400-e29b-41d4-a716-446655440000');

      expect(res.status).toBe(200);
      expect(res.body.agent.name).toBe('Test Agent');
    });

    it('should return 404 for non-existent agent', async () => {
      query.mockResolvedValueOnce({ rows: [] });

      const res = await request(app)
        .get('/agents/550e8400-e29b-41d4-a716-446655440000');

      expect(res.status).toBe(404);
    });
  });

  describe('GET /agents', () => {
    it('should list agents with pagination', async () => {
      const mockAgents = [
        { id: '1', name: 'Agent 1', reputation_score: '5.00' },
        { id: '2', name: 'Agent 2', reputation_score: '4.85' }
      ];

      query.mockResolvedValueOnce({ rows: mockAgents });

      const res = await request(app)
        .get('/agents')
        .query({ page: 1, limit: 20 });

      expect(res.status).toBe(200);
      expect(res.body.agents).toHaveLength(2);
      expect(res.body.page).toBe(1);
    });
  });
});
