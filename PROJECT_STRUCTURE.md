# Project Structure & Quick Reference

## 📁 Directory Overview

```
e:\OPD Token Allocation Engine/
│
├── 📄 index.js                       (Entry point - 18 lines)
│   ├── Initializes express app
│   ├── Runs simulation
│   ├── Sets up routes
│   └── Starts server on port 3000
│
├── 📄 package.json                   (Dependencies)
│   ├── express ^5.2.1
│   └── uuid ^13.0.0
│
├── 📄 README.md                      (500+ lines)
│   ├── Architecture overview
│   ├── API documentation
│   ├── Prioritization logic
│   ├── Edge cases & failure handling
│   ├── Data schema
│   ├── Algorithm explanation
│   ├── Performance specs
│   └── Troubleshooting
│
├── 📄 IMPLEMENTATION_SUMMARY.md       (400+ lines)
│   ├── Assignment compliance
│   ├── Algorithm design
│   ├── Edge case handling
│   ├── Code structure
│   ├── Design decisions
│   ├── Simulation results
│   └── Rubric evaluation
│
├── 📄 API_EXAMPLES.md                 (300+ lines)
│   ├── 14 endpoint examples
│   ├── Request/response pairs
│   ├── Error scenarios
│   ├── Testing workflows
│   └── Production checklist
│
├── 📄 ENHANCEMENTS.md                 (300+ lines)
│   ├── Complete list of improvements
│   ├── Before/after code
│   ├── Phase-by-phase changes
│   ├── Impact summary
│   └── Assignment coverage
│
├── 📁 data/                          (Data layer)
│   ├── 📄 store.js                  (15 lines - In-memory database)
│   │   ├── doctors: []
│   │   ├── slots: []
│   │   ├── tokens: []
│   │   ├── waitlists: {}
│   │   └── metrics: { preemption, cancellation, noShow, emergency }
│   │
│   └── 📄 initData.js                (25 lines - Initialize demo data)
│       ├── 3 doctors (D1, D2, D3)
│       ├── 5 slots with fixed capacities
│       └── Logs initialization
│
├── 📁 services/                      (Business logic)
│   └── 📄 allocationService.js        (300+ lines)
│       ├── allocateToken()           - Core allocation algorithm
│       ├── cancelToken()             - Cancellation + reallocation
│       ├── markNoShow()              - No-show handling
│       ├── rescheduleToken()         - Token rescheduling
│       ├── getPatientHistory()       - Patient tracking
│       └── getDoctorStats()          - Doctor analytics
│
├── 📁 routes/                        (API endpoints)
│   └── 📄 tokenRoutes.js              (300+ lines)
│       ├── POST /api/tokens          - Allocate
│       ├── GET /api/tokens/:id       - Get token
│       ├── POST /api/tokens/cancel   - Cancel
│       ├── POST /api/tokens/no-show  - No-show
│       ├── POST /api/tokens/emergency - Emergency
│       ├── POST /api/tokens/reschedule - Reschedule
│       ├── GET /api/slots            - All slots
│       ├── GET /api/slots/:id        - Slot details
│       ├── GET /api/doctors          - All doctors
│       ├── GET /api/doctors/:id/slots - Doctor slots
│       ├── GET /api/doctors/:id/stats - Doctor stats
│       ├── GET /api/patients/:id/history - Patient history
│       ├── GET /api/metrics          - System metrics
│       └── GET /api/health           - Health check
│
├── 📁 utils/                         (Utilities)
│   └── 📄 priority.js                 (10 lines)
│       ├── PRIORITY_MAP (5 sources)
│       └── getPriority() function
│
└── 📁 simulation/                    (Demo simulation)
    └── 📄 simulateDay.js              (200+ lines)
        ├── Phase 1: Morning rush
        ├── Phase 2: Cancellations
        ├── Phase 3: Emergency
        ├── Phase 4: No-shows
        ├── Phase 5: Afternoon rush
        ├── Final state display
        └── Analytics output
```

---

## 📊 File Statistics

| File | Lines | Purpose |
|------|-------|---------|
| index.js | 18 | Entry point |
| store.js | 15 | Data store |
| initData.js | 25 | Demo data |
| priority.js | 10 | Priority mapping |
| allocationService.js | 300+ | Business logic |
| tokenRoutes.js | 300+ | API endpoints |
| simulateDay.js | 200+ | Simulation |
| README.md | 500+ | Documentation |
| IMPLEMENTATION_SUMMARY.md | 400+ | Summary |
| API_EXAMPLES.md | 300+ | Examples |
| ENHANCEMENTS.md | 300+ | Changes |
| **TOTAL** | **2500+** | **Complete solution** |

---

## 🔄 Data Flow

### **Token Allocation Flow**
```
User Request (POST /api/tokens)
    ↓
tokenRoutes.js (HTTP handling)
    ↓
allocationService.allocateToken()
    ├─ Validation
    ├─ Check capacity
    ├─ Find lowest priority (if full)
    ├─ Preempt if needed
    ├─ Add to waitlist if needed
    └─ Update metrics
    ↓
store.js (Persist token)
    ↓
HTTP Response
```

### **Cancellation Flow**
```
User Request (POST /api/tokens/cancel)
    ↓
allocationService.cancelToken()
    ├─ Mark as CANCELLED
    ├─ Remove from allocated
    ├─ Sort waitlist by priority
    └─ Promote highest priority
    ↓
store.js (Update token + slot)
    ↓
HTTP Response
```

---

## 🎯 Key Components

### **1. Allocation Service**
- **Purpose**: Core business logic
- **Functions**: 6 public functions
- **Responsible for**: All token operations
- **File**: [services/allocationService.js](services/allocationService.js)

### **2. API Routes**
- **Purpose**: HTTP request handling
- **Endpoints**: 14 total
- **Responsible for**: Request validation, response formatting
- **File**: [routes/tokenRoutes.js](routes/tokenRoutes.js)

### **3. Data Store**
- **Purpose**: In-memory data persistence
- **Collections**: doctors, slots, tokens, waitlists, metrics
- **Responsible for**: Single source of truth
- **File**: [data/store.js](data/store.js)

### **4. Simulation**
- **Purpose**: Demonstrate system behavior
- **Phases**: 5 realistic scenarios
- **Responsible for**: Test data generation, output formatting
- **File**: [simulation/simulateDay.js](simulation/simulateDay.js)

---

## 🚀 How to Use Each File

### **For Developers**
1. Start with [README.md](README.md) - Understand system
2. Read [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) - See design
3. Review [services/allocationService.js](services/allocationService.js) - Understand logic
4. Check [routes/tokenRoutes.js](routes/tokenRoutes.js) - API structure

### **For Testing**
1. Reference [API_EXAMPLES.md](API_EXAMPLES.md) - Example requests
2. Use [ENHANCEMENTS.md](ENHANCEMENTS.md) - Change history
3. Run [simulation/simulateDay.js](simulation/simulateDay.js) - See it work
4. Check [README.md](README.md#testing) - Testing checklist

### **For Integration**
1. Read [API_EXAMPLES.md](API_EXAMPLES.md) - API reference
2. Check [README.md](README.md#api-endpoints) - All endpoints
3. Review error scenarios in [API_EXAMPLES.md](API_EXAMPLES.md#-error-scenarios)
4. Implement error handling based on status codes

### **For Maintenance**
1. Review [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) - Design decisions
2. Check [ENHANCEMENTS.md](ENHANCEMENTS.md) - What was added
3. Refer to [README.md](README.md#troubleshooting) - Common issues
4. Update [data/initData.js](data/initData.js) - Add more doctors/slots

---

## 🔍 Navigating the Codebase

### **To Add a New API Endpoint:**
1. Add function to [services/allocationService.js](services/allocationService.js)
2. Add route to [routes/tokenRoutes.js](routes/tokenRoutes.js)
3. Update [README.md](README.md#api-endpoints)
4. Add example to [API_EXAMPLES.md](API_EXAMPLES.md)

### **To Change Priority System:**
1. Edit [utils/priority.js](utils/priority.js)
2. Update [README.md](README.md#prioritization-logic)
3. Adjust [data/initData.js](data/initData.js) if needed
4. Re-run simulation

### **To Add Edge Case Handling:**
1. Implement logic in [services/allocationService.js](services/allocationService.js)
2. Add validation in relevant function
3. Return proper error/status code
4. Document in [README.md](README.md#edge-cases--failure-handling)

### **To Modify Simulation:**
1. Edit phases in [simulation/simulateDay.js](simulation/simulateDay.js)
2. Add/remove patients as needed
3. Run `node index.js` to see results
4. Update [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) with results

---

## 📋 Quick Commands

```bash
# Install dependencies
npm install

# Start server (runs simulation automatically)
node index.js

# Check health
curl http://localhost:3000/api/health

# Get all metrics
curl http://localhost:3000/api/metrics

# Get all slots
curl http://localhost:3000/api/slots

# Allocate token
curl -X POST http://localhost:3000/api/tokens \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P99","doctorId":"D1","slotId":"S1","source":"ONLINE"}'
```

---

## 🎓 Learning Path

**Beginner** (Understand the system)
1. [README.md](README.md) - Overview
2. [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) - Design

**Intermediate** (Use the API)
1. [API_EXAMPLES.md](API_EXAMPLES.md) - Example calls
2. [README.md](README.md#api-endpoints) - Endpoint details

**Advanced** (Modify code)
1. [services/allocationService.js](services/allocationService.js) - Business logic
2. [routes/tokenRoutes.js](routes/tokenRoutes.js) - API implementation
3. [ENHANCEMENTS.md](ENHANCEMENTS.md) - What was added

**Expert** (Extend system)
1. [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md) - Design decisions
2. [README.md](README.md#future-enhancements) - Next steps
3. Consider database integration, caching, etc.

---

## 💡 Tips

- **Debugging**: Check terminal output from simulation to see allocations
- **Testing**: Use curl examples from [API_EXAMPLES.md](API_EXAMPLES.md)
- **Metrics**: Hit `/api/metrics` to see current system state
- **Patient History**: Track individual patients with `/api/patients/:id/history`
- **Doctor Stats**: Monitor doctors with `/api/doctors/:id/stats`

---

## 📞 Support

- **Algorithm questions**: See [README.md](README.md#algorithm-explanation)
- **API questions**: See [API_EXAMPLES.md](API_EXAMPLES.md)
- **Design questions**: See [IMPLEMENTATION_SUMMARY.md](IMPLEMENTATION_SUMMARY.md)
- **Change log**: See [ENHANCEMENTS.md](ENHANCEMENTS.md)
