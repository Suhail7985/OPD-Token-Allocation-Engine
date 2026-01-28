# API Examples & Testing Guide

## 🚀 Quick Start

### Start the Server
```bash
cd "e:\OPD Token Allocation Engine"
node index.js
```

Server runs on: `http://localhost:3000`

The simulation will automatically run showing:
- 15 tokens allocated across 3 doctors
- 4 preemptions
- 1 emergency insertion
- 1 no-show handling
- Real-time metrics

---

## 📡 API Endpoints Reference

### 1. **Health Check**
```bash
GET /api/health
```
**Response:**
```json
{
  "status": "OPD Token Engine is running"
}
```

---

### 2. **Get All Slots Status**
```bash
GET /api/slots
```
**Response:**
```json
[
  {
    "slotId": "S1",
    "doctorId": "D1",
    "time": "09-10",
    "capacity": 2,
    "allocatedCount": 2,
    "waitlistCount": 3,
    "utilizationRate": "100.00%",
    "allocatedPatients": [
      {
        "tokenId": "abc-123",
        "patientId": "P3",
        "source": "PAID",
        "priority": 2,
        "status": "ALLOCATED",
        "createdAt": "2026-01-28T09:02:15.123Z"
      }
    ]
  }
]
```

---

### 3. **Get Specific Slot Details**
```bash
GET /api/slots/:slotId
```
**Example:**
```bash
GET /api/slots/S1
```
**Response:**
```json
{
  "slotId": "S1",
  "doctorId": "D1",
  "time": "09-10",
  "capacity": 2,
  "allocatedCount": 2,
  "waitlistCount": 3,
  "utilizationRate": "100.00%",
  "allocatedPatients": [
    {
      "tokenId": "uuid-1",
      "patientId": "P3",
      "source": "PAID",
      "priority": 2,
      "status": "ALLOCATED"
    },
    {
      "tokenId": "uuid-2",
      "patientId": "P_EMERG1",
      "source": "EMERGENCY",
      "priority": 1,
      "status": "ALLOCATED"
    }
  ],
  "waitlist": [
    {
      "tokenId": "uuid-3",
      "patientId": "P2",
      "source": "WALK_IN",
      "priority": 5
    }
  ]
}
```

---

### 4. **Allocate a Token**
```bash
POST /api/tokens
Content-Type: application/json

{
  "patientId": "P99",
  "doctorId": "D1",
  "slotId": "S1",
  "source": "ONLINE"
}
```

**Valid Sources:**
- `ONLINE` - Pre-booked online appointment
- `WALK_IN` - Same-day walk-in (lowest priority)
- `PAID` - Paid priority patient
- `FOLLOW_UP` - Returning patient
- `EMERGENCY` - Critical patient (highest priority)

**Response (Allocated):**
```json
{
  "message": "Token allocated",
  "token": {
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "patientId": "P99",
    "doctorId": "D1",
    "slotId": "S1",
    "source": "ONLINE",
    "priority": 4,
    "status": "ALLOCATED",
    "createdAt": "2026-01-28T09:05:00.000Z",
    "scheduledTime": "09-10"
  },
  "statusCode": 200,
  "preempted": false
}
```

**Response (Waitlisted):**
```json
{
  "message": "Slot full, token waitlisted",
  "token": {
    "tokenId": "...",
    "status": "WAITLISTED",
    ...
  },
  "statusCode": 202,
  "preempted": false
}
```

**Response (Preemption Occurred):**
```json
{
  "message": "High priority token allocated, low priority moved to waitlist",
  "token": {
    "tokenId": "...",
    "status": "ALLOCATED",
    ...
  },
  "statusCode": 201,
  "preempted": true,
  "preemptedToken": "uuid-of-removed-token"
}
```

**Error Response (Slot Full):**
```json
{
  "error": "Invalid source. Must be one of: EMERGENCY, PAID, FOLLOW_UP, ONLINE, WALK_IN",
  "statusCode": 400
}
```

---

### 5. **Allocate Emergency Token** (Highest Priority)
```bash
POST /api/tokens/emergency
Content-Type: application/json

{
  "patientId": "P_CRITICAL",
  "doctorId": "D1",
  "slotId": "S1"
}
```

**Note:** Emergency tokens always have priority 1 (highest) and will preempt lower-priority patients

**Response:**
```json
{
  "message": "High priority token allocated, low priority moved to waitlist",
  "token": {
    "tokenId": "uuid",
    "patientId": "P_CRITICAL",
    "source": "EMERGENCY",
    "priority": 1,
    "status": "ALLOCATED"
  },
  "statusCode": 201,
  "preempted": true,
  "preemptedToken": "uuid-of-preempted-token"
}
```

---

### 6. **Cancel Token**
```bash
POST /api/tokens/cancel
Content-Type: application/json

{
  "tokenId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Effect:**
- Token marked as CANCELLED
- Removed from allocated list
- Highest-priority waitlist patient automatically promoted

**Response:**
```json
{
  "message": "Token cancelled",
  "statusCode": 200,
  "promotedToken": "uuid-of-promoted-token"
}
```

---

### 7. **Mark No-Show**
```bash
POST /api/tokens/no-show
Content-Type: application/json

{
  "tokenId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Effect:**
- Token marked as NO_SHOW
- Treated same as cancellation for reallocation
- Highest-priority waitlist patient promoted

**Response:**
```json
{
  "message": "Token marked as no-show",
  "statusCode": 200,
  "promotedToken": "uuid-of-promoted-token"
}
```

---

### 8. **Reschedule Token**
```bash
POST /api/tokens/reschedule
Content-Type: application/json

{
  "tokenId": "550e8400-e29b-41d4-a716-446655440000",
  "newSlotId": "S2"
}
```

**Effect:**
- Token removed from current slot
- Waitlist promoted from original slot
- Token added to new slot (allocated if space, else waitlisted)

**Response (Allocated):**
```json
{
  "message": "Token rescheduled successfully",
  "token": {
    "tokenId": "...",
    "slotId": "S2",
    "status": "ALLOCATED"
  },
  "statusCode": 200
}
```

**Response (Waitlisted):**
```json
{
  "message": "Token rescheduled but added to new slot's waitlist",
  "token": {
    "tokenId": "...",
    "slotId": "S2",
    "status": "WAITLISTED"
  },
  "statusCode": 202
}
```

---

### 9. **Get Token Details**
```bash
GET /api/tokens/:tokenId
```

**Example:**
```bash
GET /api/tokens/550e8400-e29b-41d4-a716-446655440000
```

**Response:**
```json
{
  "tokenId": "550e8400-e29b-41d4-a716-446655440000",
  "patientId": "P3",
  "doctorId": "D1",
  "slotId": "S1",
  "source": "PAID",
  "priority": 2,
  "status": "ALLOCATED",
  "createdAt": "2026-01-28T09:02:15.123Z",
  "scheduledTime": "09-10",
  "doctorName": "Dr. A",
  "slotTime": "09-10"
}
```

---

### 10. **Get Patient History**
```bash
GET /api/patients/:patientId/history
```

**Example:**
```bash
GET /api/patients/P3/history
```

**Response:**
```json
{
  "patientId": "P3",
  "tokens": [
    {
      "tokenId": "uuid-1",
      "patientId": "P3",
      "doctorId": "D1",
      "slotId": "S1",
      "source": "PAID",
      "priority": 2,
      "status": "ALLOCATED",
      "createdAt": "2026-01-28T09:02:15.123Z",
      "scheduledTime": "09-10"
    }
  ],
  "statusCode": 200
}
```

---

### 11. **Get Doctor Statistics**
```bash
GET /api/doctors/:doctorId/stats
```

**Example:**
```bash
GET /api/doctors/D1/stats
```

**Response:**
```json
{
  "doctorId": "D1",
  "totalSlots": 2,
  "totalTokens": 7,
  "allocated": 4,
  "completed": 0,
  "cancelled": 0,
  "noShow": 0,
  "statusCode": 200
}
```

---

### 12. **Get Doctor Slots**
```bash
GET /api/doctors/:doctorId/slots
```

**Example:**
```bash
GET /api/doctors/D1/slots
```

**Response:**
```json
[
  {
    "slotId": "S1",
    "time": "09-10",
    "capacity": 2,
    "allocatedCount": 2,
    "waitlistCount": 3
  },
  {
    "slotId": "S2",
    "time": "10-11",
    "capacity": 2,
    "allocatedCount": 2,
    "waitlistCount": 0
  }
]
```

---

### 13. **Get All Doctors**
```bash
GET /api/doctors
```

**Response:**
```json
[
  {
    "doctorId": "D1",
    "name": "Dr. A",
    "totalSlots": 2,
    "totalPatients": 7
  },
  {
    "doctorId": "D2",
    "name": "Dr. B",
    "totalSlots": 2,
    "totalPatients": 3
  },
  {
    "doctorId": "D3",
    "name": "Dr. C",
    "totalSlots": 1,
    "totalPatients": 1
  }
]
```

---

### 14. **Get Comprehensive Metrics**
```bash
GET /api/metrics
```

**Response:**
```json
{
  "summary": {
    "totalTokens": 15,
    "allocated": 10,
    "waitlisted": 4,
    "cancelled": 0,
    "noShow": 1,
    "preemptionCount": 4,
    "emergencyCount": 1
  },
  "utilization": {
    "totalCapacity": 10,
    "totalAllocated": 10,
    "averageUtilization": "100.00%"
  },
  "sourceDistribution": {
    "ONLINE": 4,
    "WALK_IN": 5,
    "PAID": 2,
    "FOLLOW_UP": 3,
    "EMERGENCY": 1
  },
  "slotMetrics": [
    {
      "slotId": "S1",
      "doctorId": "D1",
      "time": "09-10",
      "capacity": 2,
      "allocated": 2,
      "waitlist": 3,
      "utilization": "100.00%"
    },
    ...
  ]
}
```

---

## 🧪 Testing Workflow

### **Scenario 1: Basic Allocation**
```bash
# 1. Check initial state
curl http://localhost:3000/api/metrics

# 2. Allocate new token
curl -X POST http://localhost:3000/api/tokens \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P100","doctorId":"D1","slotId":"S1","source":"WALK_IN"}'

# 3. Verify in metrics
curl http://localhost:3000/api/metrics
```

### **Scenario 2: Preemption**
```bash
# 1. Get current slot state
curl http://localhost:3000/api/slots/S1

# 2. Allocate high-priority PAID token (will preempt WALK_IN)
curl -X POST http://localhost:3000/api/tokens \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P101","doctorId":"D1","slotId":"S1","source":"PAID"}'

# 3. See preemption count increased
curl http://localhost:3000/api/metrics | grep preemption
```

### **Scenario 3: Cancellation & Promotion**
```bash
# 1. Get token ID from metrics
TOKENID=$(curl -s http://localhost:3000/api/slots/S1 | grep tokenId | head -1 | cut -d'"' -f4)

# 2. Cancel that token
curl -X POST http://localhost:3000/api/tokens/cancel \
  -H "Content-Type: application/json" \
  -d "{\"tokenId\":\"$TOKENID\"}"

# 3. Verify waitlist promoted
curl http://localhost:3000/api/slots/S1
```

### **Scenario 4: No-Show Handling**
```bash
# Cancel a token via no-show instead of cancellation
TOKENID="<get-from-metrics>"

curl -X POST http://localhost:3000/api/tokens/no-show \
  -H "Content-Type: application/json" \
  -d "{\"tokenId\":\"$TOKENID\"}"

# Verify promotion
curl http://localhost:3000/api/metrics
```

---

## 🔴 Error Scenarios

### **Invalid Source**
```bash
curl -X POST http://localhost:3000/api/tokens \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P99","doctorId":"D1","slotId":"S1","source":"INVALID"}'
```
**Response (400):**
```json
{
  "error": "Invalid source. Must be one of: EMERGENCY, PAID, FOLLOW_UP, ONLINE, WALK_IN",
  "statusCode": 400
}
```

### **Slot Not Found**
```bash
curl -X POST http://localhost:3000/api/tokens \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P99","doctorId":"D1","slotId":"INVALID","source":"ONLINE"}'
```
**Response (404):**
```json
{
  "error": "Slot not found",
  "statusCode": 404
}
```

### **Missing Required Fields**
```bash
curl -X POST http://localhost:3000/api/tokens \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P99","doctorId":"D1"}'
```
**Response (400):**
```json
{
  "error": "Missing required fields: patientId, doctorId, slotId, source",
  "statusCode": 400
}
```

---

## 📊 Interpreting Metrics

| Metric | Meaning | Good Range |
|--------|---------|-----------|
| Utilization | % of slots filled | 80-100% |
| Preemptions | High-priority arrivals | < 10% of total |
| No-Shows | Patients who didn't arrive | < 5% of total |
| Waitlist | Patients waiting | < 20% of allocated |

---

## 🎯 Production Checklist

- ✅ All 14 endpoints working
- ✅ Error handling with proper status codes
- ✅ Input validation on all endpoints
- ✅ Metrics tracking all events
- ✅ Simulation demonstrating real scenarios
- ✅ Documentation complete
- ✅ No data loss on operations
- ✅ Scalable architecture
