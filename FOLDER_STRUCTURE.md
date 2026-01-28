# Project Folder Structure

```
e:\OPD Token Allocation Engine\
│
├── 📄 index.js                         # Server entry point - starts Express app & simulation
├── 📄 package.json                     # Dependencies (express, uuid)
├── 📄 README.md                        # Project overview & quick start
├── 📄 FOLDER_STRUCTURE.md              # This file
├── 📄 API.md                           # Complete API documentation
├── 📄 test-api.js                      # Automated test suite (11 tests)
│
├── 📁 data/                            # Data initialization & storage
│   ├── 📄 initData.js                  # Initialize 3 doctors and 5 slots
│   └── 📄 store.js                     # In-memory data store (single source of truth)
│
├── 📁 routes/                          # API endpoint handlers
│   └── 📄 tokenRoutes.js               # All 14 API endpoints
│
├── 📁 services/                        # Business logic
│   └── 📄 allocationService.js         # Core allocation algorithm & operations
│
├── 📁 simulation/                      # OPD day simulation
│   └── 📄 simulateDay.js               # 5-phase realistic OPD scenario
│
└── 📁 utils/                           # Helper utilities
    └── 📄 priority.js                  # Priority level mapping
```

---

## File Descriptions

### Core Files

| File | Lines | Purpose |
|------|-------|---------|
| **index.js** | 18 | Server initialization: loads data, runs simulation, starts Express on port 3000 |
| **package.json** | 12 | NPM dependencies & project metadata |

### Data Layer (`data/`)

| File | Lines | Purpose |
|------|-------|---------|
| **store.js** | 15 | In-memory database - holds doctors[], slots[], tokens[], waitlists{}, metrics{} |
| **initData.js** | 35 | Initializes 3 sample doctors (D1, D2, D3) with 5 slots and capacity limits |

### API Layer (`routes/`)

| File | Lines | Purpose |
|------|-------|---------|
| **tokenRoutes.js** | 300+ | Express routes for 14 API endpoints with HTTP handlers and validation |

### Business Logic (`services/`)

| File | Lines | Purpose |
|------|-------|---------|
| **allocationService.js** | 327 | Core algorithm with 6 functions: allocateToken, cancelToken, markNoShow, rescheduleToken, getPatientHistory, getDoctorStats |

### Simulation (`simulation/`)

| File | Lines | Purpose |
|------|-------|---------|
| **simulateDay.js** | 200+ | 5-phase realistic OPD scenario with 15 patients, showing all features in action |

### Utilities (`utils/`)

| File | Lines | Purpose |
|------|-------|---------|
| **priority.js** | 15 | Maps token sources (ONLINE, PAID, etc.) to numeric priority levels (1-5) |

### Testing & Documentation

| File | Lines | Purpose |
|------|-------|---------|
| **test-api.js** | 213 | Node.js script to test all 11 API endpoints automatically |
| **README.md** | - | Project overview, features, comparison with others, quick start |
| **API.md** | - | Complete API documentation with examples for all 14 endpoints |
| **FOLDER_STRUCTURE.md** | - | This file - explains project organization |

---

## Data Flow

```
User Request
    ↓
tokenRoutes.js (HTTP Handler)
    ↓
allocationService.js (Business Logic)
    ↓
store.js (Data Persistence)
    ↓
Response sent back to user
```

---

## Startup Process

```
1. node index.js
   ↓
2. initData() initializes 3 doctors + 5 slots
   ↓
3. simulateDay() runs 5-phase scenario
   ↓
4. Express server starts on port 3000
   ↓
5. Ready for API requests
```

---

## Data Models

### Doctor Object
```javascript
{
  doctorId: "D1",
  name: "Dr. A",
  specialization: "Cardiology"
}
```

### Slot Object
```javascript
{
  slotId: "S1",
  doctorId: "D1",
  time: "09-10",
  capacity: 2,
  allocatedTokens: [],
  date: "2026-01-28"
}
```

### Token Object
```javascript
{
  tokenId: "uuid",
  patientId: "P1",
  doctorId: "D1",
  slotId: "S1",
  source: "ONLINE",      // ONLINE, WALK_IN, PAID, FOLLOW_UP, EMERGENCY
  priority: 4,           // 1=Emergency, 2=Paid, 3=Follow-up, 4=Online, 5=Walk-in
  status: "ALLOCATED",   // ALLOCATED, WAITLISTED, CANCELLED, NO_SHOW
  createdAt: "ISO-8601",
  scheduledTime: "ISO-8601"
}
```

### Store (Full Data Structure)
```javascript
{
  doctors: [],           // Array of doctor objects
  slots: [],             // Array of slot objects with allocatedTokens arrays
  tokens: [],            // Array of all tokens created
  waitlists: {           // Keyed by slotId
    "S1": [...tokens],
    "S2": [...tokens]
  },
  metrics: {             // System-wide metrics
    preemptionCount: 4,
    cancellationCount: 0,
    noShowCount: 1,
    emergencyCount: 0
  }
}
```

---

## How Data Flows

### Token Allocation
```
POST /api/tokens
  → tokenRoutes.js (validate input)
  → allocationService.allocateToken()
    → Check slot exists in store
    → Check if space available
    → If yes: add to slot.allocatedTokens
    → If no: check priority & preempt if needed
    → Add token to store.tokens
  → Return 200/201 response
```

### Cancellation & Promotion
```
POST /api/tokens/cancel
  → tokenRoutes.js (validate tokenId)
  → allocationService.cancelToken()
    → Find token in store.tokens
    → Remove from slot.allocatedTokens
    → Get waitlist for that slot from store.waitlists
    → If waitlist has patients:
      → Promote highest priority
      → Add to slot.allocatedTokens
      → Remove from waitlist
    → Update store.metrics
  → Return 200 response
```

### Get Metrics
```
GET /api/metrics
  → tokenRoutes.js
  → return store.metrics
  → Also calculate:
    → total tokens (store.tokens.length)
    → allocated (count of ALLOCATED status)
    → waitlisted (count in store.waitlists)
    → no-shows (count of NO_SHOW status)
```

---

## Key Design Decisions

### 1. **In-Memory Store**
- ✅ Fast (microseconds)
- ✅ Simple (no database setup)
- ✅ Good for demonstrations
- ❌ Lost on server restart (can add persistence later)

### 2. **Service Layer Pattern**
- Routes only handle HTTP
- AllocationService handles business logic
- Easy to test and maintain

### 3. **Atomic Operations**
- All state changes in allocationService
- No race conditions
- Consistent data

### 4. **Priority-Based Allocation**
- Fair to emergency cases
- Respects paid patients
- Optimizes slot utilization

### 5. **Automatic Waitlist Promotion**
- No manual admin work
- Patients don't need to reapply
- Reduces wait time

---

## Testing

### Running Tests
```bash
# Start server (Terminal 1)
node index.js

# Run tests (Terminal 2)
node test-api.js
```

### Test Coverage
- ✅ Health check
- ✅ Token allocation
- ✅ Slot queries
- ✅ Doctor statistics
- ✅ Patient history
- ✅ System metrics
- ✅ Token cancellation

Result: **11/11 tests passing (100%)**

---

## Future Expansion Points

### Database Integration
```
Replace store.js with:
- PostgreSQL/MongoDB
- Add persistence layer
- Support data recovery
```

### Real-Time Updates
```
Add WebSockets:
- Live queue status
- Real-time notifications
- Push to patients
```

### API Authentication
```
Add JWT/OAuth:
- Doctor login
- Patient authentication
- Admin panel
```

### Advanced Features
```
- Machine learning for no-show prediction
- Automatic slot duration adjustment
- Multi-location support
- Appointment rescheduling API
```

---

## Dependencies

```json
{
  "express": "^5.2.1",  // REST API framework
  "uuid": "^13.0.0"     // Unique ID generation
}
```

Install with:
```bash
npm install
```

---

## File Relationships

```
index.js
  ├── data/initData.js (initialize data)
  ├── routes/tokenRoutes.js (setup routes)
  │   └── services/allocationService.js
  │       └── data/store.js
  ├── simulation/simulateDay.js
  │   └── services/allocationService.js
  │       └── data/store.js
  └── Express listen on port 3000

test-api.js
  └── Makes HTTP requests to running server
```

---

**Version:** 1.0  
**Last Updated:** January 28, 2026
