/**
 * Property-based tests for auth routes
 * Feature: surplus-iq
 * Uses: fast-check, supertest, mongodb-memory-server
 */

const request = require('supertest');
const fc = require('fast-check');
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Set JWT_SECRET before importing app
process.env.JWT_SECRET = 'test-secret-key-for-property-tests';

const app = require('../index');
const User = require('../models/User');

let mongod;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  const uri = mongod.getUri();
  await mongoose.connect(uri);
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}, 30000);

afterEach(async () => {
  await User.deleteMany({});
});

// Arbitraries
const validRole = () => fc.constantFrom('restaurant', 'ngo', 'admin');

const validEmail = () =>
  fc.tuple(
    fc.stringMatching(/^[a-z][a-z0-9]{2,8}$/),
    fc.stringMatching(/^[a-z]{2,6}$/)
  ).map(([local, domain]) => `${local}@${domain}.com`);

const validName = () =>
  fc.stringMatching(/^[A-Za-z ]{2,20}$/);

const validPassword = () =>
  fc.string({ minLength: 6, maxLength: 30 }).filter(s => s.trim().length >= 6);

const validRegistrationPayload = () =>
  fc.record({
    name: validName(),
    email: validEmail(),
    password: validPassword(),
    role: validRole(),
  });

// ─── Property 1: Registration round-trip creates user and returns JWT ──────────
// Feature: surplus-iq, Property 1
// Validates: Requirements 1.2, 1.5
describe('Property 1: Registration round-trip creates user and returns JWT', () => {
  test('valid registration returns 201 with JWT and user is persisted', async () => {
    await fc.assert(
      fc.asyncProperty(validRegistrationPayload(), async (payload) => {
        const res = await request(app)
          .post('/api/auth/register')
          .send(payload);

        expect(res.status).toBe(201);
        expect(res.body).toHaveProperty('token');
        expect(typeof res.body.token).toBe('string');

        // Verify user exists in DB
        const user = await User.findOne({ email: payload.email.toLowerCase().trim() });
        expect(user).not.toBeNull();
        expect(user.name).toBe(payload.name);
        expect(user.role).toBe(payload.role);

        // JWT must be decodable
        const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
        expect(decoded.id).toBe(user._id.toString());
        expect(decoded.role).toBe(payload.role);

        // Cleanup for next iteration
        await User.deleteMany({});
      }),
      { numRuns: 10 }
    );
  });
});

// ─── Property 2: Duplicate email registration is rejected ─────────────────────
// Feature: surplus-iq, Property 2
// Validates: Requirements 1.3
describe('Property 2: Duplicate email registration is rejected', () => {
  test('registering with an already-used email returns 409', async () => {
    await fc.assert(
      fc.asyncProperty(
        validRegistrationPayload(),
        validRegistrationPayload(),
        async (first, second) => {
          // Register first user
          await request(app).post('/api/auth/register').send(first);

          // Attempt duplicate with same email, different other fields
          const duplicate = { ...second, email: first.email };
          const res = await request(app)
            .post('/api/auth/register')
            .send(duplicate);

          expect(res.status).toBe(409);
          expect(res.body).toHaveProperty('error');

          await User.deleteMany({});
        }
      ),
      { numRuns: 10 }
    );
  });
});

// ─── Property 3: Registration with missing fields returns 400 ─────────────────
// Feature: surplus-iq, Property 3
// Validates: Requirements 1.4
describe('Property 3: Registration with missing fields returns 400', () => {
  test('omitting any required field returns 400', async () => {
    const requiredFields = ['name', 'email', 'password', 'role'];

    await fc.assert(
      fc.asyncProperty(
        validRegistrationPayload(),
        fc.subarray(requiredFields, { minLength: 1 }),
        async (payload, fieldsToOmit) => {
          const incomplete = { ...payload };
          for (const field of fieldsToOmit) {
            delete incomplete[field];
          }

          const res = await request(app)
            .post('/api/auth/register')
            .send(incomplete);

          expect(res.status).toBe(400);
          expect(res.body).toHaveProperty('error');
        }
      ),
      { numRuns: 10 }
    );
  });
});

// ─── Property 4: Passwords are stored as bcrypt hashes ────────────────────────
// Feature: surplus-iq, Property 4
// Validates: Requirements 1.5
describe('Property 4: Passwords are stored as bcrypt hashes', () => {
  test('stored password is a bcrypt hash with cost factor >= 10', async () => {
    await fc.assert(
      fc.asyncProperty(validRegistrationPayload(), async (payload) => {
        await request(app).post('/api/auth/register').send(payload);

        const user = await User.findOne({ email: payload.email.toLowerCase().trim() });
        expect(user).not.toBeNull();

        // Must not be plaintext
        expect(user.password).not.toBe(payload.password);

        // Must be a valid bcrypt hash
        const isBcrypt = await bcrypt.compare(payload.password, user.password);
        expect(isBcrypt).toBe(true);

        // Extract cost factor from bcrypt hash ($2b$<cost>$...)
        const costFactor = parseInt(user.password.split('$')[2], 10);
        expect(costFactor).toBeGreaterThanOrEqual(10);

        await User.deleteMany({});
      }),
      { numRuns: 10 }
    );
  });
});

// ─── Property 5: Login round-trip returns JWT with correct claims ──────────────
// Feature: surplus-iq, Property 5
// Validates: Requirements 2.2, 2.5
describe('Property 5: Login round-trip returns JWT with correct claims', () => {
  test('login with correct credentials returns 200 with JWT containing id and role', async () => {
    await fc.assert(
      fc.asyncProperty(validRegistrationPayload(), async (payload) => {
        // Register first
        await request(app).post('/api/auth/register').send(payload);

        const beforeLogin = Math.floor(Date.now() / 1000);

        // Login
        const res = await request(app)
          .post('/api/auth/login')
          .send({ email: payload.email, password: payload.password });

        const afterLogin = Math.floor(Date.now() / 1000);

        expect(res.status).toBe(200);
        expect(res.body).toHaveProperty('token');

        const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);

        // Correct role
        expect(decoded.role).toBe(payload.role);

        // id must match DB user
        const user = await User.findOne({ email: payload.email.toLowerCase().trim() });
        expect(decoded.id).toBe(user._id.toString());

        // Expiry must be ~24h from issuance (within a 5-second window)
        const expectedExpiry = beforeLogin + 24 * 60 * 60;
        expect(decoded.exp).toBeGreaterThanOrEqual(expectedExpiry - 5);
        expect(decoded.exp).toBeLessThanOrEqual(afterLogin + 24 * 60 * 60 + 5);

        await User.deleteMany({});
      }),
      { numRuns: 10 }
    );
  });
});

// ─── Property 6: Login with wrong credentials returns 401 ─────────────────────
// Feature: surplus-iq, Property 6
// Validates: Requirements 2.3, 2.4
describe('Property 6: Login with wrong credentials returns 401', () => {
  test('login with wrong password returns 401', async () => {
    await fc.assert(
      fc.asyncProperty(
        validRegistrationPayload(),
        validPassword(),
        async (payload, wrongPassword) => {
          fc.pre(wrongPassword !== payload.password);

          await request(app).post('/api/auth/register').send(payload);

          const res = await request(app)
            .post('/api/auth/login')
            .send({ email: payload.email, password: wrongPassword });

          expect(res.status).toBe(401);
          expect(res.body).toHaveProperty('error');

          await User.deleteMany({});
        }
      ),
      { numRuns: 10 }
    );
  });

  test('login with non-existent email returns 401', async () => {
    await fc.assert(
      fc.asyncProperty(
        validEmail(),
        validPassword(),
        async (email, password) => {
          // Ensure no user with this email exists
          await User.deleteMany({ email: email.toLowerCase().trim() });

          const res = await request(app)
            .post('/api/auth/login')
            .send({ email, password });

          expect(res.status).toBe(401);
          expect(res.body).toHaveProperty('error');
        }
      ),
      { numRuns: 10 }
    );
  });
});
