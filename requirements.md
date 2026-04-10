# Requirements Document

## Introduction

Surplus IQ is a full-stack AI-driven surplus food management system that connects restaurants with NGOs to reduce food waste. Restaurants list surplus food, NGOs claim it for pickup, and an AI module predicts future surplus quantities. A CSR dashboard tracks environmental and social impact metrics. The system is built with React (frontend), Node.js/Express (backend), MongoDB (database), and Python/scikit-learn (ML model).

## Glossary

- **System**: The Surplus IQ application as a whole
- **Auth_Service**: The backend authentication module handling registration and login
- **Food_Service**: The backend module managing food listing creation and retrieval
- **Claim_Service**: The backend module managing food claim requests
- **ML_Service**: The Python-based microservice that exposes surplus food predictions
- **CSR_Dashboard**: The frontend component displaying sustainability and CSR metrics
- **Restaurant_Dashboard**: The frontend dashboard available to users with the restaurant role
- **NGO_Dashboard**: The frontend dashboard available to users with the NGO role
- **Admin_Dashboard**: The frontend dashboard available to users with the admin role
- **Restaurant**: A user with the restaurant role who lists surplus food
- **NGO**: A user with the NGO role who claims surplus food for distribution
- **Admin**: A user with the admin role who oversees the platform
- **FoodListing**: A record representing surplus food posted by a Restaurant, containing food name, quantity, expiry time, and location
- **Claim**: A record representing an NGO's request to pick up a specific FoodListing
- **Prediction**: The ML_Service output representing the predicted surplus food quantity for a given set of inputs

---

## Requirements

### Requirement 1: User Registration

**User Story:** As a new user (restaurant, NGO, or admin), I want to register an account with a role, so that I can access role-appropriate features of the platform.

#### Acceptance Criteria

1. THE Auth_Service SHALL expose a POST `/api/auth/register` endpoint that accepts name, email, password, and role (one of: `restaurant`, `ngo`, `admin`).
2. WHEN a registration request is received with a valid and unique email, THE Auth_Service SHALL create a new user record in the `users` collection and return a 201 status with a JSON Web Token.
3. IF a registration request is received with an email that already exists in the `users` collection, THEN THE Auth_Service SHALL return a 409 status with a descriptive error message.
4. IF a registration request is received with a missing required field (name, email, password, or role), THEN THE Auth_Service SHALL return a 400 status with a descriptive error message.
5. THE Auth_Service SHALL store passwords as bcrypt hashes with a minimum cost factor of 10 before persisting to the database.

---

### Requirement 2: User Login

**User Story:** As a registered user, I want to log in with my email and password, so that I can access my role-specific dashboard.

#### Acceptance Criteria

1. THE Auth_Service SHALL expose a POST `/api/auth/login` endpoint that accepts email and password.
2. WHEN a login request is received with a valid email and matching password, THE Auth_Service SHALL return a 200 status with a JSON Web Token containing the user's id and role.
3. IF a login request is received with an email that does not exist in the `users` collection, THEN THE Auth_Service SHALL return a 401 status with a descriptive error message.
4. IF a login request is received with an incorrect password, THEN THE Auth_Service SHALL return a 401 status with a descriptive error message.
5. THE Auth_Service SHALL sign JSON Web Tokens with an expiry of 24 hours.

---

### Requirement 3: Add Surplus Food Listing

**User Story:** As a restaurant, I want to add a surplus food listing with details, so that NGOs can discover and claim available food.

#### Acceptance Criteria

1. THE Food_Service SHALL expose a POST `/api/food` endpoint protected by JWT authentication.
2. WHEN an authenticated Restaurant submits a food listing with food name, quantity (numeric, in kg), expiry time (ISO 8601 datetime), and location (string), THE Food_Service SHALL create a new record in the `food_listings` collection and return a 201 status with the created FoodListing.
3. IF a food listing request is received with a missing required field (food name, quantity, expiry time, or location), THEN THE Food_Service SHALL return a 400 status with a descriptive error message.
4. IF a food listing request is received from a user whose role is not `restaurant`, THEN THE Food_Service SHALL return a 403 status with a descriptive error message.
5. THE Food_Service SHALL associate each FoodListing with the authenticated user's id as the `postedBy` field.
6. THE Food_Service SHALL set the initial status of each FoodListing to `available`.

---

### Requirement 4: View Available Food Listings

**User Story:** As an NGO or admin, I want to view all available food listings, so that I can identify food to claim.

#### Acceptance Criteria

1. THE Food_Service SHALL expose a GET `/api/food` endpoint protected by JWT authentication.
2. WHEN an authenticated user requests the food listings, THE Food_Service SHALL return a 200 status with an array of all FoodListings where status is `available`.
3. THE Food_Service SHALL include the fields food name, quantity, expiry time, location, postedBy (restaurant name), and status in each returned FoodListing.
4. WHEN no available food listings exist, THE Food_Service SHALL return a 200 status with an empty array.

---

### Requirement 5: Claim Food Listing

**User Story:** As an NGO, I want to claim a food listing for pickup, so that I can distribute it to people in need.

#### Acceptance Criteria

1. THE Claim_Service SHALL expose a POST `/api/claims` endpoint protected by JWT authentication.
2. WHEN an authenticated NGO submits a claim request with a valid `foodListingId`, THE Claim_Service SHALL create a new record in the `claims` collection with status `pending` and return a 201 status with the created Claim.
3. IF a claim request is received from a user whose role is not `ngo`, THEN THE Claim_Service SHALL return a 403 status with a descriptive error message.
4. IF a claim request references a `foodListingId` that does not exist in the `food_listings` collection, THEN THE Claim_Service SHALL return a 404 status with a descriptive error message.
5. IF a claim request references a FoodListing whose status is not `available`, THEN THE Claim_Service SHALL return a 409 status with a descriptive error message indicating the listing is no longer available.
6. WHEN a Claim is successfully created, THE Claim_Service SHALL update the corresponding FoodListing status from `available` to `claimed`.

---

### Requirement 6: MongoDB Data Models

**User Story:** As a developer, I want well-defined Mongoose models, so that data is consistently structured and validated at the database layer.

#### Acceptance Criteria

1. THE System SHALL define a `User` Mongoose model with fields: name (String, required), email (String, required, unique), password (String, required), role (String, enum: [`restaurant`, `ngo`, `admin`], required), createdAt (Date, default: now).
2. THE System SHALL define a `FoodListing` Mongoose model with fields: foodName (String, required), quantity (Number, required), expiryTime (Date, required), location (String, required), status (String, enum: [`available`, `claimed`], default: `available`), postedBy (ObjectId, ref: `User`, required), createdAt (Date, default: now).
3. THE System SHALL define a `Claim` Mongoose model with fields: foodListingId (ObjectId, ref: `FoodListing`, required), claimedBy (ObjectId, ref: `User`, required), status (String, enum: [`pending`, `completed`], default: `pending`), createdAt (Date, default: now).

---

### Requirement 7: Frontend Authentication Pages

**User Story:** As a new or returning user, I want a login and registration page, so that I can access the platform.

#### Acceptance Criteria

1. THE System SHALL provide a `/register` route rendering a registration form with fields for name, email, password, and role selection.
2. THE System SHALL provide a `/login` route rendering a login form with fields for email and password.
3. WHEN a user submits the registration form with valid data, THE System SHALL call the Auth_Service registration endpoint via Axios and redirect the user to their role-specific dashboard on success.
4. WHEN a user submits the login form with valid credentials, THE System SHALL call the Auth_Service login endpoint via Axios, store the returned JWT in localStorage, and redirect the user to their role-specific dashboard.
5. IF the Auth_Service returns an error response, THEN THE System SHALL display the error message to the user on the same page without navigating away.
6. WHILE a user holds a valid JWT in localStorage, THE System SHALL redirect unauthenticated routes (login/register) to the user's role-specific dashboard.

---

### Requirement 8: Restaurant Dashboard

**User Story:** As a restaurant, I want a dashboard to add food listings and view my posted listings, so that I can manage my surplus food contributions.

#### Acceptance Criteria

1. THE Restaurant_Dashboard SHALL be accessible only to authenticated users with the `restaurant` role; users with other roles SHALL be redirected to their own dashboard.
2. THE Restaurant_Dashboard SHALL render a form to add a new food listing with inputs for food name, quantity, expiry time, and location.
3. WHEN a restaurant submits the add food form with valid data, THE Restaurant_Dashboard SHALL call the Food_Service POST endpoint via Axios and display the new listing in the listings table on success.
4. THE Restaurant_Dashboard SHALL render a table displaying all food listings posted by the authenticated restaurant, showing food name, quantity, expiry time, location, and status.
5. THE Restaurant_Dashboard SHALL display the ML_Service surplus prediction result for the authenticated restaurant, showing predicted surplus quantity based on day of week, previous food quantity, and demand inputs.

---

### Requirement 9: NGO Dashboard

**User Story:** As an NGO, I want a dashboard to view available food listings and claim them, so that I can efficiently coordinate food pickups.

#### Acceptance Criteria

1. THE NGO_Dashboard SHALL be accessible only to authenticated users with the `ngo` role; users with other roles SHALL be redirected to their own dashboard.
2. THE NGO_Dashboard SHALL render a table of all available food listings retrieved from the Food_Service GET endpoint, showing food name, quantity, expiry time, location, and posted by.
3. WHEN an NGO clicks the claim button on a listing, THE NGO_Dashboard SHALL call the Claim_Service POST endpoint via Axios and update the listing's status in the table to `claimed` on success.
4. IF the Claim_Service returns an error response, THEN THE NGO_Dashboard SHALL display the error message to the user without navigating away.

---

### Requirement 10: AI Surplus Prediction (ML Service)

**User Story:** As a restaurant, I want the system to predict how much surplus food I will have, so that I can plan donations proactively.

#### Acceptance Criteria

1. THE ML_Service SHALL expose a POST `/predict` endpoint accepting a JSON body with fields: `day_of_week` (integer 0–6), `previous_quantity` (numeric, in kg), `demand` (numeric).
2. WHEN a valid prediction request is received, THE ML_Service SHALL return a 200 status with a JSON body containing the field `predicted_surplus` (numeric, in kg).
3. THE ML_Service SHALL use a Random Forest Regressor model trained with scikit-learn on synthetic data representing day of week, previous food quantity, and demand as features.
4. IF a prediction request is received with missing or invalid fields, THEN THE ML_Service SHALL return a 400 status with a descriptive error message.
5. THE ML_Service SHALL be implemented using FastAPI and run on port 8000.

---

### Requirement 11: Backend–ML Service Integration

**User Story:** As a developer, I want the Node.js backend to proxy prediction requests to the ML service, so that the frontend communicates with a single backend.

#### Acceptance Criteria

1. THE Food_Service SHALL expose a POST `/api/food/predict` endpoint protected by JWT authentication.
2. WHEN an authenticated user submits a prediction request with `day_of_week`, `previous_quantity`, and `demand`, THE Food_Service SHALL forward the request to the ML_Service `/predict` endpoint using an HTTP client.
3. WHEN the ML_Service returns a successful prediction, THE Food_Service SHALL return a 200 status with the `predicted_surplus` value to the caller.
4. IF the ML_Service is unavailable or returns an error, THEN THE Food_Service SHALL return a 502 status with a descriptive error message.

---

### Requirement 12: CSR Dashboard

**User Story:** As an admin or restaurant, I want to view CSR impact metrics, so that I can report on sustainability contributions.

#### Acceptance Criteria

1. THE CSR_Dashboard SHALL be rendered as a section within the Restaurant_Dashboard and Admin_Dashboard.
2. THE System SHALL expose a GET `/api/csr/metrics` endpoint protected by JWT authentication that computes and returns: `totalFoodSaved` (sum of quantity across all claimed FoodListings, in kg), `peopleFed` (totalFoodSaved divided by 0.4, rounded to the nearest integer), `co2Reduced` (totalFoodSaved multiplied by 2.5, in kg CO2).
3. WHEN the CSR_Dashboard is rendered, THE System SHALL call the `/api/csr/metrics` endpoint via Axios and display the three metrics: total food saved (kg), number of people served, and estimated CO2 reduction (kg).
4. IF the `/api/csr/metrics` endpoint returns an error, THEN THE CSR_Dashboard SHALL display a descriptive error message in place of the metrics.
