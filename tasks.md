# Implementation Plan: Surplus IQ

## Overview

Implement the Surplus IQ platform incrementally: project scaffolding → MongoDB models → backend routes → ML service → frontend → integration wiring. Each task builds on the previous, ending with a fully connected system.

## Tasks

- [x] 1. Scaffold project structure
  - Create `server/`, `server/middleware/`, `server/routes/`, `server/models/` directories with placeholder `index.js`
  - Create `ml_service/` directory with placeholder `main.py`, `model.py`, and `requirements.txt` (fastapi, uvicorn, scikit-learn, numpy)
  - Initialize `client/` with Vite + React (`npm create vite@latest client -- --template react`)
  - Create `client/src/api/`, `client/src/context/`, `client/src/pages/`, `client/src/components/`, `client/src/routes/` directories
  - Add `server/package.json` with dependencies: express, mongoose, jsonwebtoken, bcryptjs, axios, dotenv, cors
  - Add `server/.env` template with `MONGO_URI`, `JWT_SECRET`, `ML_SERVICE_URL=http://localhost:8000`
  - _Requirements: 6.1, 6.2, 6.3, 10.5, 11.1_

- [x] 2. Implement MongoDB models
  - [x] 2.1 Create `server/models/User.js` with the Mongoose schema (name, email, password, role, createdAt)
    - _Requirements: 6.1_
  - [x] 2.2 Create `server/models/FoodListing.js` with the Mongoose schema (foodName, quantity, expiryTime, location, status, postedBy, createdAt)
    - _Requirements: 6.2_
  - [x] 2.3 Create `server/models/Claim.js` with the Mongoose schema (foodListingId, claimedBy, status, createdAt)
    - _Requirements: 6.3_

- [x] 3. Implement JWT auth middleware and Express app entry point
  - [x] 3.1 Create `server/middleware/auth.js` — reads `Authorization: Bearer <token>`, verifies with `jsonwebtoken`, attaches `req.user = { id, role }`, returns 401 on failure
    - _Requirements: 3.1, 4.1, 5.1, 11.1, 12.2_
  - [x] 3.2 Create `server/index.js` — sets up Express app, connects to MongoDB via Mongoose, mounts all routers under `/api`, registers global error handler, listens on port 3000
    - _Requirements: 1.1, 2.1, 3.1, 4.1, 5.1_

- [ ] 4. Implement Auth routes
  - [x] 4.1 Create `server/routes/auth.js` with `POST /api/auth/register`
    - Validate required fields (name, email, password, role); return 400 if missing
    - Check email uniqueness; return 409 if duplicate
    - Hash password with bcrypt (rounds=10), create User, sign and return JWT (24h)
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_
  - [x] 4.2 Add `POST /api/auth/login` to `server/routes/auth.js`
    - Validate fields; find user by email (401 if not found); bcrypt compare (401 if mismatch); return JWT with `{ id, role }` payload
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_
  - [x] 4.3 Write property tests for auth routes (fast-check)
    - **Property 1: Registration round-trip creates user and returns JWT** — `// Feature: surplus-iq, Property 1`
    - **Property 2: Duplicate email registration is rejected** — `// Feature: surplus-iq, Property 2`
    - **Property 3: Registration with missing fields returns 400** — `// Feature: surplus-iq, Property 3`
    - **Property 4: Passwords are stored as bcrypt hashes** — `// Feature: surplus-iq, Property 4`
    - **Property 5: Login round-trip returns JWT with correct claims** — `// Feature: surplus-iq, Property 5`
    - **Property 6: Login with wrong credentials returns 401** — `// Feature: surplus-iq, Property 6`
    - Use `mongodb-memory-server` for in-memory DB; run minimum 100 iterations each
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 2.2, 2.3, 2.4, 2.5_

- [ ] 5. Implement Food routes
  - [x] 5.1 Create `server/routes/food.js` with `POST /api/food`
    - Require auth middleware + restaurant role (403 otherwise)
    - Validate required fields; return 400 if missing
    - Create FoodListing with `postedBy = req.user.id`, `status = 'available'`; return 201
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6_
  - [x] 5.2 Add `GET /api/food` to `server/routes/food.js`
    - Require auth middleware
    - Return all FoodListings where `status === 'available'`, populated with `postedBy.name`
    - Return empty array if none exist
    - _Requirements: 4.1, 4.2, 4.3, 4.4_
  - [x] 5.3 Add `POST /api/food/predict` to `server/routes/food.js`
    - Require auth middleware
    - Forward `{ day_of_week, previous_quantity, demand }` to ML Service via axios
    - Return 200 with `{ predicted_surplus }` on success; return 502 if ML Service unavailable
    - _Requirements: 11.1, 11.2, 11.3, 11.4_
  - [ ] 5.4 Write property tests for food routes (fast-check)
    - **Property 7: Food listing creation round-trip** — `// Feature: surplus-iq, Property 7`
    - **Property 8: Non-restaurant users cannot create food listings** — `// Feature: surplus-iq, Property 8`
    - **Property 9: GET food listings returns only available listings** — `// Feature: surplus-iq, Property 9`
    - **Property 14: ML prediction proxy faithfully relays results** — `// Feature: surplus-iq, Property 14`
    - _Requirements: 3.2, 3.4, 3.5, 3.6, 4.2, 4.3, 11.2, 11.3_

- [ ] 6. Implement Claims and CSR routes
  - [x] 6.1 Create `server/routes/claims.js` with `POST /api/claims`
    - Require auth middleware + ngo role (403 otherwise)
    - Validate `foodListingId`; return 404 if listing not found
    - Return 409 if listing status is not `available`
    - Create Claim with `status: 'pending'`; atomically update listing status to `claimed`; return 201
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_
  - [x] 6.2 Create `server/routes/csr.js` with `GET /api/csr/metrics`
    - Require auth middleware
    - Aggregate all FoodListings where `status === 'claimed'`; compute `totalFoodSaved`, `peopleFed`, `co2Reduced`
    - Return 200 with metrics JSON
    - _Requirements: 12.2_
  - [ ] 6.3 Write property tests for claims and CSR routes (fast-check)
    - **Property 10: Claim creation transitions listing status** — `// Feature: surplus-iq, Property 10`
    - **Property 11: Claiming an already-claimed listing returns 409** — `// Feature: surplus-iq, Property 11`
    - **Property 12: Non-NGO users cannot create claims** — `// Feature: surplus-iq, Property 12`
    - **Property 15: CSR metrics are computed correctly from claimed listings** — `// Feature: surplus-iq, Property 15`
    - _Requirements: 5.2, 5.3, 5.5, 5.6, 12.2_

- [ ] 7. Checkpoint — Ensure all backend tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 8. Implement Python FastAPI ML Service
  - [x] 8.1 Create `ml_service/model.py`
    - Define `PredictionInput` and `PredictionOutput` Pydantic models
    - Implement `train_model()` that generates synthetic data and trains a `RandomForestRegressor`
    - Implement `predict(input: PredictionInput) -> PredictionOutput`
    - Add custom validator on `PredictionInput` enforcing `0 <= day_of_week <= 6`
    - _Requirements: 10.1, 10.2, 10.3, 10.4_
  - [x] 8.2 Create `ml_service/main.py`
    - Set up FastAPI app; load/train model at startup
    - Expose `POST /predict` endpoint; return 400 for custom validation errors, 500 for inference errors
    - Run on port 8000
    - _Requirements: 10.1, 10.2, 10.4, 10.5_
  - [ ] 8.3 Write property tests for ML Service (Hypothesis)
    - **Property 13: ML prediction returns non-negative numeric surplus** — `# Feature: surplus-iq, Property 13`
    - Generate valid `(day_of_week in 0–6, non-negative previous_quantity, non-negative demand)` triples; assert `predicted_surplus >= 0` and is numeric
    - Run minimum 100 examples
    - _Requirements: 10.2_

- [ ] 9. Implement React frontend foundation
  - [x] 9.1 Create `client/src/api/axios.js`
    - Configure Axios instance with `baseURL = 'http://localhost:3000'`
    - Add request interceptor to attach `Authorization: Bearer <token>` from localStorage
    - Add response interceptor to catch 401 responses, clear localStorage, and redirect to `/login`
    - _Requirements: 7.4, 7.5_
  - [x] 9.2 Create `client/src/context/AuthContext.jsx`
    - Decode JWT from localStorage on mount; expose `user`, `login(token)`, `logout()` helpers
    - _Requirements: 7.4, 7.6_
  - [x] 9.3 Create `client/src/routes/ProtectedRoute.jsx` and `client/src/routes/RoleRoute.jsx`
    - `ProtectedRoute` — redirects unauthenticated users to `/login`
    - `RoleRoute` — redirects authenticated users to their role-specific dashboard if role doesn't match
    - _Requirements: 7.6, 8.1, 9.1_
  - [x] 9.4 Create `client/src/App.jsx` with React Router setup
    - Define routes: `/login`, `/register`, `/dashboard/restaurant`, `/dashboard/ngo`, `/dashboard/admin`
    - Wrap role dashboards with `ProtectedRoute` + `RoleRoute`
    - Redirect unknown routes to appropriate dashboard or `/login`
    - _Requirements: 7.1, 7.2, 7.6, 8.1, 9.1_

- [ ] 10. Implement Auth pages
  - [x] 10.1 Create `client/src/pages/Register.jsx`
    - Render form with name, email, password, role (select) fields
    - On submit, call `POST /api/auth/register` via Axios; on success redirect to role dashboard; on error display inline error
    - _Requirements: 7.1, 7.3, 7.5_
  - [x] 10.2 Create `client/src/pages/Login.jsx`
    - Render form with email and password fields
    - On submit, call `POST /api/auth/login` via Axios; store JWT in localStorage; redirect to role dashboard; on error display inline error
    - _Requirements: 7.2, 7.4, 7.5_

- [ ] 11. Implement shared components
  - [x] 11.1 Create `client/src/components/CSRDashboard.jsx`
    - On mount, call `GET /api/csr/metrics` via Axios
    - Display `totalFoodSaved`, `peopleFed`, `co2Reduced`; show fallback error message on failure
    - _Requirements: 12.1, 12.3, 12.4_
  - [x] 11.2 Create `client/src/components/FoodListingForm.jsx`
    - Controlled form with foodName, quantity, expiryTime, location inputs
    - Accepts `onSubmit` callback prop; displays inline validation errors
    - _Requirements: 8.2, 8.3_
  - [x] 11.3 Create `client/src/components/FoodListingsTable.jsx`
    - Accepts `listings` array prop; renders table with foodName, quantity, expiryTime, location, status columns
    - Optionally accepts `onClaim` callback prop to render a claim button per row
    - _Requirements: 8.4, 9.2, 9.3_
  - [x] 11.4 Create `client/src/components/PredictionWidget.jsx`
    - Inputs for day_of_week, previous_quantity, demand; on submit calls `POST /api/food/predict` via Axios
    - Displays `predicted_surplus` result or error message
    - _Requirements: 8.5_

- [ ] 12. Implement role dashboards
  - [x] 12.1 Create `client/src/pages/RestaurantDashboard.jsx`
    - Render `FoodListingForm` — on submit POST to `/api/food`, append result to listings state
    - Render `FoodListingsTable` with restaurant's own listings
    - Render `PredictionWidget`
    - Render `CSRDashboard`
    - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5, 12.1_
  - [x] 12.2 Create `client/src/pages/NGODashboard.jsx`
    - On mount, fetch available listings from `GET /api/food`
    - Render `FoodListingsTable` with claim button; on claim POST to `/api/claims`, update listing status in local state to `claimed`; display error inline on failure
    - _Requirements: 9.1, 9.2, 9.3, 9.4_
  - [x] 12.3 Create `client/src/pages/AdminDashboard.jsx`
    - Fetch and display all food listings (available + claimed)
    - Render `CSRDashboard`
    - _Requirements: 12.1_

- [ ] 13. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 14. Write integration tests
  - [ ] 14.1 Write end-to-end integration test (Jest + Supertest + mongodb-memory-server)
    - Flow: register restaurant → login → create listing → register NGO → login → claim listing → verify CSR metrics reflect the claim
    - _Requirements: 1.2, 3.2, 5.2, 5.6, 12.2_
  - [ ] 14.2 Write ML Service proxy integration test
    - Start ML Service (or mock); verify Node.js backend `/api/food/predict` successfully proxies and returns `predicted_surplus`
    - _Requirements: 11.2, 11.3_
  - [ ] 14.3 Write MongoDB model integration tests
    - Verify User, FoodListing, Claim models persist and retrieve correctly against `mongodb-memory-server`
    - Verify schema validation rejects documents missing required fields
    - _Requirements: 6.1, 6.2, 6.3_

- [ ] 15. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use fast-check (Node.js backend) and Hypothesis (Python ML service), each running ≥ 100 iterations
- Each property test is annotated with `// Feature: surplus-iq, Property N` for traceability
- Use `mongodb-memory-server` for all backend tests to avoid a live MongoDB dependency
