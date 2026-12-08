# MediSlot – Clinic Appointment Booking System

**CHARUSAT ITUE301 – Advanced Web Development Frameworks | Practical Examination (SET B)**

---

## 1. Project Introduction

**MediSlot** is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) clinic appointment booking and consultation queue management platform. It enables patients to register, authenticate via JWT, browse real-time doctor availability, book In-person or Video consultations with automatic fee calculation, and manage or cancel their bookings. Doctors can log in to a dedicated lazy-loaded **Doctor Panel** to toggle their availability (automatically invalidating the server cache) and advance appointment statuses through a strict clinical workflow (`booked → checked-in → in-consultation → completed`).

---

## 2. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite, React Router DOM v6, Context API, Axios, CSS3 |
| **Backend** | Node.js, Express.js, Mongoose, bcrypt, jsonwebtoken (1h expiry), node-cache, Node.js EventEmitter |
| **Database** | MongoDB (`User`, `Doctor`, `Appointment` collections) |

---

## 3. Folder Structure

```text
MediSlot/
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── NavBar.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── DoctorPanel.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyAppointmentsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   └── doctorController.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── utils/
│   │   ├── cache.js
│   │   └── seed.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── .gitignore
└── README.md
```

---

## 4. Installation Instructions

1. Ensure **Node.js (v18+)** and **MongoDB** are installed on your system.
2. Clone or open the `MediSlot` directory.
3. Install backend dependencies:
   ```bash
   cd MediSlot/backend
   npm install
   ```
4. Install frontend dependencies:
   ```bash
   cd ../frontend
   npm install
   ```

---

## 5. Frontend Setup

1. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```
2. Start the Vite development server:
   ```bash
   cd MediSlot/frontend
   npm run dev
   ```
3. To create a production build and verify code-split chunks:
   ```bash
   npm run build
   ```

---

## 6. Backend Setup

1. Copy `backend/.env.example` to `backend/.env` and configure your values.
2. Seed default doctors (4 doctors including 1 unavailable doctor) and demo user accounts:
   ```bash
   cd MediSlot/backend
   npm run seed
   ```
   *(Note: `server.js` also automatically seeds on startup if the `doctors` collection is empty.)*
3. Start the Express server:
   ```bash
   npm start
   ```

### Default Seeded Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Patient** | `patient@medislot.com` | `password123` |
| **Doctor** | `doctor@medislot.com` | `password123` |
| **Admin** | `admin@medislot.com` | `password123` |

---

## 7. MongoDB Connection

MediSlot connects to MongoDB via Mongoose in `backend/config/db.js` using `process.env.MONGO_URI`.

- **Local MongoDB**: `mongodb://127.0.0.1:27017/medislot`
- **MongoDB Atlas**: `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/medislot?retryWrites=true&w=majority`

If MongoDB is not running locally, start the MongoDB Windows Service (`net start MongoDB`) or update `MONGO_URI` in `backend/.env` with your MongoDB Atlas connection string.

---

## 8. Environment Variables

### `backend/.env.example`
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=your_secret_key
```

### `frontend/.env.example`
```env
VITE_API_URL=http://localhost:5000
```

> **Note:** Never commit real `.env` files to version control. Both are excluded in `.gitignore`.

---

## 9. API Endpoint Documentation

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Auth / Role | Description | Success / Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a new patient (hashes password via bcrypt) | `201`, `400`, `409`, `500` |
| `POST` | `/auth/login` | Public | Authenticate user & return 1h JWT | `200`, `400`, `401`, `500` |
| `GET` | `/doctors` | Public | List all doctors (`X-Cache: MISS` / `HIT`, 60s TTL) | `200`, `500` |
| `PATCH` | `/doctors/:id` | `authGuard` + `doctor`/`admin` | Update availability/fee & invalidate `doctors:all` cache | `200`, `400`, `401`, `403`, `404` |
| `POST` | `/appointments` | `authGuard` + `patient` + `validateAppointment` | Book appointment, compute fee on backend, emit reminder event | `201`, `400`, `401`, `403`, `404`, `409` |
| `GET` | `/appointments/my` | `authGuard` | Fetch logged-in patient's appointments (populated with doctor) | `200`, `401`, `500` |
| `GET` | `/appointments` | `authGuard` + `doctor`/`admin` | Fetch all clinic appointments for Doctor Panel | `200`, `401`, `403`, `500` |
| `PATCH` | `/appointments/:id/cancel` | `authGuard` | Cancel own `booked` appointment & release slot | `200`, `400`, `401`, `403`, `404` |
| `PATCH` | `/appointments/:id/status` | `authGuard` + `doctor`/`admin` | Advance status (`booked → checked-in → in-consultation → completed`) | `200`, `400`, `401`, `403`, `404` |

---

## 10. Richardson Maturity Model (RMM) Explanation

MediSlot's API adheres to **Level 2 of the Richardson Maturity Model**:
- **Level 0 (Swamp of POX):** Single URI + single HTTP method (e.g., `POST /api` for everything). MediSlot avoids this.
- **Level 1 (Resources):** Distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/auth/login`).
- **Level 2 (HTTP Verbs & Status Codes):** Uses proper HTTP methods (`GET` for retrieval, `POST` for creation, `PATCH` for partial state updates like `/cancel`, `/status`, and doctor availability) paired with semantically accurate status codes (`200 OK`, `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`, `500 Internal Server Error`).
- **Level 3 (HATEOAS):** Would include hypermedia `_links` in responses; MediSlot stops at Level 2 as standard for React SPAs.

---

## 11. Lazy Loading Bundle-Size Comparison Table

`DoctorPanel` is code-split using `React.lazy(() => import('./pages/DoctorPanel'))` and wrapped in `<Suspense>` inside `frontend/src/App.jsx`. Patients never download the Doctor Panel JavaScript unless they navigate to `/doctor`.

Measured from `npm run build` (`vite build`):

| Chunk / Asset | Raw Size | Gzip Size | Purpose |
| :--- | :---: | :---: | :--- |
| `dist/assets/index-DRCpRTPD.js` | `244.41 kB` | `81.22 kB` | Main application bundle (Login, Book, My Appointments, Router, Axios) |
| `dist/assets/DoctorPanel-7mPrrreb.js` | `4.71 kB` | `1.60 kB` | Lazy-loaded `DoctorPanel` chunk (fetched on-demand for doctor role) |
| `dist/assets/index-CDoUQqSR.css` | `10.98 kB` | `2.82 kB` | Application stylesheet |

---

## 12. Cache MISS / HIT Performance Table

`GET /api/v1/doctors` caches the doctor list in memory using `node-cache` under key `doctors:all` with a **60-second TTL**, sets the `X-Cache` response header (`MISS` or `HIT`), and invalidates the key on `PATCH /api/v1/doctors/:id`.

Measured against local MongoDB:

| Trial | Cache MISS (Client / Server) | Cache HIT (Client / Server) | Speedup |
| :--- | :---: | :---: | :---: |
| **Run 1** | `40.73 ms` / `28 ms` | `18.92 ms` / `1 ms` | ~2.15× client / 28× server |
| **Run 2** | `10.43 ms` / `4 ms` | `1.52 ms` / `1 ms` | ~6.86× client / 4× server |
| **Run 3** | `12.62 ms` / `5 ms` | `3.91 ms` / `1 ms` | ~3.23× client / 5× server |

---

## 13. EventEmitter Explanation

- `backend/events/appointmentEvents.js` defines `AppointmentEventEmitter extends EventEmitter` and exports a single shared instance.
- After `POST /api/v1/appointments` persists the appointment in MongoDB, it emits `'appointment-booked'` with `{ appointmentNo, doctorName, date, timeSlot }` and immediately returns **HTTP 201**.
- `backend/listeners/reminderListener.js` listens for `'appointment-booked'`, logs `[REMINDER] start`, simulates a 2-second SMS delivery via `setTimeout`, and logs `[REMINDER] done`.
- All listener logic is wrapped in `try/catch` so background errors never crash the Express server, and the HTTP response (`[POST] [/api/v1/appointments] [201] [32 ms]`) completes well before `[REMINDER] done`.

---

## 14. Scaling Analysis for Three Backend Instances

If MediSlot is scaled horizontally behind a load balancer with **3 Node.js/Express instances**, the current in-process mechanisms face limitations:

1. **`node-cache` (In-Memory Cache):**
   - *Problem:* Each instance has its own isolated RAM cache. When Instance 1 handles `PATCH /api/v1/doctors/:id` and deletes `doctors:all`, Instances 2 and 3 still serve stale doctor availability until their 60s TTL expires.
   - *Replacement:* **Redis** (shared distributed cache). All 3 instances read from and invalidate the same Redis key.
2. **`EventEmitter` (In-Process Background Jobs):**
   - *Problem:* Events emitted on Instance 1 only run on Instance 1. If Instance 1 crashes or restarts during the 2-second delay, the reminder job is lost permanently with no retry.
   - *Replacement:* A **shared message broker / job queue** such as **BullMQ (backed by Redis)** or **RabbitMQ**, providing persistence, retries, dead-letter queues, and worker scaling.
3. **Appointment Slot-Clash Check:**
   - *Problem:* A read-then-write check (`findOne` followed by `create`) across 3 instances can suffer a race condition where two concurrent requests for the same doctor, date, and slot both pass `findOne` before either writes.
   - *Replacement:* **Database-level atomic protection** — a MongoDB **partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` with `partialFilterExpression: { status: { $ne: 'cancelled' } }` (or MongoDB multi-document transactions).
4. **Stateless Service Design:**
   - By moving cache (Redis), job queues (BullMQ/RabbitMQ), and concurrency locks (MongoDB unique index) out of Node.js process memory, each Express instance becomes **stateless** (especially since JWTs are already stateless), allowing any instance to serve any request safely.

---

## 15. How to Run the Complete Project

1. Start MongoDB (`mongodb://127.0.0.1:27017/medislot`).
2. **Terminal 1 (Backend):**
   ```bash
   cd MediSlot/backend
   npm install
   npm start
   ```
3. **Terminal 2 (Frontend):**
   ```bash
   cd MediSlot/frontend
   npm install
   npm run dev
   ```
4. Open `http://localhost:5173` in your browser.
