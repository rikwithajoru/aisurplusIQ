# Design Document: Surplus IQ

## Overview

Surplus IQ is a full-stack AI-driven surplus food management platform connecting restaurants with NGOs to reduce food waste. The system enables restaurants to list surplus food, NGOs to claim it, and provides AI-powered surplus predictions alongside CSR impact metrics.

The architecture follows a microservices-inspired approach with three distinct runtime processes:

- **React SPA** — user-facing frontend served statically
- **Node.js/Express API** — primary backend handling auth, food listings, claims, and CSR metrics; proxies ML requests
- **Python FastAPI ML Service** — standalone prediction microservice using scikit-learn

```mermaid
graph TD
    Browser["React SPA (Vite)"] -->|REST/JSON| NodeAPI["Node.js/Express API :3000"]
    NodeAPI -->|HTTP proxy| MLService["Python FastAPI ML Service :8000"]
    NodeAPI -->|Mongoose ODM| MongoDB[(MongoDB)]
    MLService -->|in-memory model| RFModel["Random Forest Model (scikit-learn)"]
```

---

## Architecture

### System Layers

```mermaid
graph LR
    subgraph Frontend
        AuthPages["Auth Pages\n/login /register"]
        RestDash["Restaurant Dashboard"]
        NGODash["NGO Dashboard"]
        AdminDash["Admin Dashboard"]
        CSRWidget["CSR Dashboard Widget"]
    end

    subgraph Backend ["Node.js/Express Backend"]
        AuthRouter["/api/auth"]
        FoodRouter["/api/food"]
        ClaimRouter["/api/claims"]
        CSRRouter["/api/csr"]
        AuthMiddleware["JWT Auth Middleware"]
    end

    subgraph MLService ["Python FastAPI :8000"]
        PredictEndpoint["/predict"]
        RFModel["RandomForestRegressor"]
    end

    subgraph Database
        MongoDB[(MongoDB)]
        UsersCol["users collection"]
        FoodCol["food_listings collection"]
        ClaimsCol["claims collection"]
    end

    Frontend -->|Axios| Backend
    FoodRouter -->|axios/http| MLService
    Backend -->|Mongoose| Database
```

### Request Flow: Authentication

1. Client POSTs credentials to `/api/auth/register` or `/api/auth/login`
2. Auth router validates input, hashes password (register) or compares hash (login)
3. On success, signs and returns a JWT (24h expiry, payload: `{ id, role }`)
4. Client stores JWT in `localStorage`; subsequent requests include `Authorization: Bearer <token>`

### Request Flow: Food Listing & Claiming

1. Restaurant POSTs to `/api/food` with JWT → Food_Service creates listing with `status: available`
2. NGO GETs `/api/food` → receives all listings where `status === 'available'`
3. NGO POSTs to `/api/claims` with `foodListingId` → Claim_Service creates claim, atomically updates listing status to `claimed`

### Request Flow: ML Prediction

1. Restaurant frontend POSTs to `/api/food/predict` with `{ day_of_week, previous_quantity, demand }`
2. Node.js backend forwards request to `http://localhost:8000/predict`
3. ML Service returns `{ predicted_surplus }`, backend relays to client

---

## Components and Interfaces

### Backend: Express Application

**Entry point:** `server/index.js`

```
server/
  index.js              # Express app setup, MongoDB connection, route mounting
  middleware/
    auth.js             # JWT verification middleware
  routes/
    auth.js             # POST /api/auth/register, POST /api/auth/login
    food.js             # POST /api/food, GET /api/food, POST /api/food/predict
    claims.js           # POST /api/claims
    csr.js              # GET /api/csr/metrics
  models/
    User.js             # Mongoose User model
    FoodListing.js      # Mongoose FoodListing model
    Claim.js            # Mongoose Claim model
```

**JWT Auth Middleware** (`middleware/auth.js`):
- Reads `Authorization: Bearer <token>` header
- Verifies token with `jsonwebtoken`; attaches `req.user = { id, role }` on success
- Returns 401 if missing or invalid

**Auth Router** (`routes/auth.js`):
- `POST /api/auth/register` — validates body, checks email uniqueness, bcrypt hashes password (rounds=10), creates User, returns JWT
- `POST /api/auth/login` — validates body, finds user by email, bcrypt compares, returns JWT

**Food Router** (`routes/food.js`):
- `POST /api/food` — requires auth + restaurant role, creates FoodListing
- `GET /api/food` — requires auth, returns all available listings (populated `postedBy.name`)
- `POST /api/food/predict` — requires auth, proxies to ML Service via axios

**Claims Router** (`routes/claims.js`):
- `POST /api/claims` — requires auth + ngo role, validates listing exists and is available, creates Claim, updates listing status

**CSR Router** (`routes/csr.js`):
- `GET /api/csr/metrics` — requires auth, aggregates claimed listings, computes metrics

### ML Service: FastAPI Application

**Entry point:** `ml_service/main.py`

```
ml_service/
  main.py               # FastAPI app, /predict endpoint
  model.py              # Model training and prediction logic
  requirements.txt      # fastapi, uvicorn, scikit-learn, numpy
```

**Prediction Endpoint** (`POST /predict`):
- Input: `{ day_of_week: int (0-6), previous_quantity: float, demand: float }`
- Output: `{ predicted_surplus: float }`
- Model loaded at startup; trained on synthetic data at first run

### Frontend: React SPA

**Structure:**
```
client/src/
  api/
    axios.js            # Axios instance with baseURL + JWT interceptor
  context/
    AuthContext.jsx     # JWT decode, user state, login/logout helpers
  pages/
    Login.jsx
    Register.jsx
    RestaurantDashboard.jsx
    NGODashboard.jsx
    AdminDashboard.jsx
  components/
    CSRDashboard.jsx    # Reusable CSR metrics widget
    FoodListingForm.jsx
    FoodListingsTable.jsx
    PredictionWidget.jsx
  routes/
    ProtectedRoute.jsx  # Redirects unauthenticated users
    RoleRoute.jsx       # Redirects users to role-appropriate dashboard
  App.jsx               # React Router setup
```

**Routing logic:**
- `/login`, `/register` — redirect to role dashboard if JWT present
- `/dashboard/restaurant` — requires auth + restaurant role
- `/dashboard/ngo` — requires auth + ngo role
- `/dashboard/admin` — requires auth + admin role
- Unknown routes → redirect to appropriate dashboard or login

---

## Data Models

### User (Mongoose)

```js
{
  name:      { type: String, required: true },
  email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:  { type: String, required: true },           // bcrypt hash
  role:      { type: String, enum: ['restaurant', 'ngo', 'admin'], required: true },
  createdAt: { type: Date, default: Date.now }
}
```

### FoodListing (Mongoose)

```js
{
  foodName:   { type: String, required: true },
  quantity:   { type: Number, required: true, min: 0 },  // kg
  expiryTime: { type: Date, required: true },
  location:   { type: String, required: true },
  status:     { type: String, enum: ['available', 'claimed'], default: 'available' },
  postedBy:   { type: ObjectId, ref: 'User', required: true },
  createdAt:  { type: Date, default: Date.now }
}
```

### Claim (Mongoose)

```js
{
  foodListingId: { type: ObjectId, ref: 'FoodListing', required: true },
  claimedBy:     { type: ObjectId, ref: 'User', required: true },
  status:        { type: String, enum: ['pending', 'completed'], default: 'pending' },
  createdAt:     { type: Date, default: Date.now }
}
```

### ML Prediction Input/Output (Pydantic)

```python
class PredictionInput(BaseModel):
    day_of_week: int        # 0 (Monday) – 6 (Sunday)
    previous_quantity: float  # kg
    demand: float

class PredictionOutput(BaseModel):
    predicted_surplus: float  # kg
```

### CSR Metrics Response

```json
{
  "totalFoodSaved": 120.5,
  "peopleFed": 301,
  "co2Reduced": 301.25
}
```

Computation:
- `totalFoodSaved` = `SUM(quantity)` across all FoodListings where `status === 'claimed'`
- `peopleFed` = `Math.round(totalFoodSaved / 0.4)`
- `co2Reduced` = `totalFoodSaved * 2.5`

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Registration round-trip creates user and returns JWT

*For any* valid registration payload (any name, unique email, password, and role from the allowed set), submitting it to the registration endpoint should result in a 201 response containing a valid JWT, and the user should be retrievable from the database.

**Validates: Requirements 1.2, 1.5**

### Property 2: Duplicate email registration is rejected

*For any* user that has already been registered, attempting to register again with the same email should return a 409 status regardless of the other fields provided.

**Validates: Requirements 1.3**

### Property 3: Registration with missing fields returns 400

*For any* registration payload with one or more required fields (name, email, password, role) omitted, the endpoint should return a 400 status.

**Validates: Requirements 1.4**

### Property 4: Passwords are stored as bcrypt hashes

*For any* password string submitted during registration, the value stored in the database should be a valid bcrypt hash (not the plaintext password) with a cost factor of at least 10.

**Validates: Requirements 1.5**

### Property 5: Login round-trip returns JWT with correct claims

*For any* registered user (any role), logging in with the correct credentials should return a 200 response with a JWT whose decoded payload contains the correct user id and role, and whose expiry is exactly 24 hours from issuance.

**Validates: Requirements 2.2, 2.5**

### Property 6: Login with wrong credentials returns 401

*For any* registered user, logging in with an incorrect password, or logging in with an email that does not exist, should return a 401 status.

**Validates: Requirements 2.3, 2.4**

### Property 7: Food listing creation round-trip

*For any* valid food listing payload submitted by an authenticated restaurant user, the endpoint should return a 201 response with the created listing, where `postedBy` equals the authenticated user's id, `status` equals `available`, and all submitted fields are preserved.

**Validates: Requirements 3.2, 3.5, 3.6**

### Property 8: Non-restaurant users cannot create food listings

*For any* authenticated user whose role is `ngo` or `admin`, attempting to create a food listing should return a 403 status.

**Validates: Requirements 3.4**

### Property 9: GET food listings returns only available listings

*For any* collection of food listings with mixed statuses, the GET `/api/food` endpoint should return only those listings whose status is `available`, and each returned listing should contain all required fields (foodName, quantity, expiryTime, location, postedBy name, status).

**Validates: Requirements 4.2, 4.3**

### Property 10: Claim creation transitions listing status

*For any* available food listing, when an authenticated NGO user claims it, a claim record with status `pending` should be created and the food listing's status should transition to `claimed`.

**Validates: Requirements 5.2, 5.6**

### Property 11: Claiming an already-claimed listing returns 409

*For any* food listing that has already been claimed, any subsequent claim attempt should return a 409 status, leaving the existing claim and listing state unchanged.

**Validates: Requirements 5.5**

### Property 12: Non-NGO users cannot create claims

*For any* authenticated user whose role is `restaurant` or `admin`, attempting to create a claim should return a 403 status.

**Validates: Requirements 5.3**

### Property 13: ML prediction returns non-negative numeric surplus

*For any* valid prediction input (day_of_week in 0–6, non-negative previous_quantity, non-negative demand), the ML Service should return a 200 response with a `predicted_surplus` field that is a non-negative numeric value.

**Validates: Requirements 10.2**

### Property 14: ML prediction proxy faithfully relays results

*For any* valid prediction input submitted to the Node.js proxy endpoint `/api/food/predict`, the returned `predicted_surplus` should equal the value returned by the ML Service for the same input (verified with mocks).

**Validates: Requirements 11.2, 11.3**

### Property 15: CSR metrics are computed correctly from claimed listings

*For any* collection of claimed food listings with known quantities, the `/api/csr/metrics` endpoint should return `totalFoodSaved` equal to the sum of all claimed quantities, `peopleFed` equal to `round(totalFoodSaved / 0.4)`, and `co2Reduced` equal to `totalFoodSaved * 2.5`.

**Validates: Requirements 12.2**

---

## Error Handling

### Backend (Node.js/Express)

| Scenario | HTTP Status | Response Shape |
|---|---|---|
| Missing required field | 400 | `{ error: "descriptive message" }` |
| Invalid JWT / no token | 401 | `{ error: "Unauthorized" }` |
| Wrong role for endpoint | 403 | `{ error: "Forbidden" }` |
| Resource not found | 404 | `{ error: "Not found" }` |
| Duplicate email | 409 | `{ error: "Email already registered" }` |
| Listing already claimed | 409 | `{ error: "Listing is no longer available" }` |
| ML Service unavailable | 502 | `{ error: "Prediction service unavailable" }` |
| Unhandled server error | 500 | `{ error: "Internal server error" }` |

A global error handler middleware catches unhandled errors and returns 500. All route handlers use `try/catch` and pass errors to `next(err)`.

### ML Service (FastAPI)

| Scenario | HTTP Status | Response Shape |
|---|---|---|
| Missing/invalid fields | 422 (FastAPI default) | Pydantic validation error detail |
| Custom validation (e.g. day_of_week out of range) | 400 | `{ "detail": "descriptive message" }` |
| Model inference error | 500 | `{ "detail": "Prediction failed" }` |

FastAPI's built-in Pydantic validation handles most input errors automatically. A custom validator on `PredictionInput` enforces `0 <= day_of_week <= 6`.

### Frontend (React)

- All Axios calls are wrapped in `try/catch`; error responses surface the `error` field from the response body
- Auth errors (401) trigger logout and redirect to `/login` via an Axios response interceptor
- Form submission errors are displayed inline on the same page (no navigation)
- CSR Dashboard shows a fallback error message if the metrics endpoint fails

---

## Testing Strategy

### Unit Tests (Jest + Supertest for backend; Vitest + React Testing Library for frontend)

Focus on specific examples, edge cases, and error conditions:

- Auth routes: valid registration, duplicate email, missing fields, valid login, wrong password
- Food routes: role enforcement (403 for non-restaurant), missing fields (400), listing creation
- Claims routes: role enforcement (403 for non-NGO), non-existent listing (404), already-claimed (409)
- CSR metrics: correct formula computation with known data
- Mongoose models: schema validation rejects documents missing required fields
- Frontend components: form rendering, error display, redirect behavior

### Property-Based Tests (fast-check for Node.js backend; Hypothesis for Python ML Service)

Property-based testing is appropriate here because the backend contains pure business logic functions (JWT generation, password hashing, status transitions, metric computations) and the ML service has a clear input/output contract. Each property test runs a minimum of 100 iterations.

Each test is tagged with a comment in the format:
`// Feature: surplus-iq, Property N: <property_text>`

**Backend property tests (fast-check):**

- **Property 1** — Generate arbitrary valid registration payloads; verify 201 + JWT + user in DB
- **Properties 2 & 3** — Generate duplicate emails and incomplete payloads; verify 409/400
- **Property 4** — Generate arbitrary password strings; verify stored value is bcrypt hash with cost ≥ 10
- **Property 5** — Register then login with any valid credentials; verify JWT claims and 24h expiry
- **Property 6** — Generate wrong passwords and non-existent emails; verify 401
- **Properties 7 & 8** — Generate food listing payloads for restaurant/non-restaurant users; verify 201/403 and field preservation
- **Property 9** — Generate mixed-status listing sets; verify GET returns only available with all required fields
- **Properties 10 & 11** — Generate claim scenarios; verify status transitions and double-claim rejection
- **Property 12** — Generate non-NGO users; verify 403 on claim attempt
- **Property 14** — Mock ML Service; verify proxy faithfully relays any prediction result
- **Property 15** — Generate arbitrary sets of claimed listings with known quantities; verify metric formulas

**ML Service property tests (Hypothesis):**

- **Property 13** — Generate valid `(day_of_week, previous_quantity, demand)` triples; verify `predicted_surplus >= 0` and is numeric

### Integration Tests

- End-to-end flow: register → login → create listing → claim listing → verify CSR metrics update
- ML Service connectivity: Node.js backend successfully proxies to running ML Service
- MongoDB connection: verify models persist and retrieve correctly against a test database (use `mongodb-memory-server`)

### Smoke Tests

- ML Service starts on port 8000 with a trained model loaded
- Node.js server connects to MongoDB on startup
- FastAPI `/predict` endpoint is reachable from Node.js backend
