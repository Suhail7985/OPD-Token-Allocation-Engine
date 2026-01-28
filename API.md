# API Documentation - OPD Token Allocation Engine

Complete reference for all 14 API endpoints with examples, request/response formats, and status codes.

---

## Base URL

```
http://localhost:3000/api
```

All requests return JSON responses.

---

## 1. Health Check

### Endpoint
```
GET /api/health
```

### Purpose
Check if the server is running and healthy.

### Request
```bash
curl http://localhost:3000/api/health
```

### Response (200 OK)
```json
{
  "status": "OPD Token Engine is running"
}
```

### Status Codes
- `200` - Server is healthy

---

## 2. Allocate Token

### Endpoint
```
POST /api/tokens
```

### Purpose
Allocate a new token to a patient for a specific doctor's slot. Handles priority-based allocation and preemption.

### Request
```bash
curl -X POST http://localhost:3000/api/tokens \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "P1",
    "doctorId": "D1",
    "slotId": "S1",
    "source": "WALK_IN"
  }'
```

### Request Body
| Field | Type | Required | Values |
|-------|------|----------|--------|
| patientId | string | Yes | Patient identifier (e.g., "P1", "P_EMERG1") |
| doctorId | string | Yes | Doctor identifier (e.g., "D1", "D2") |
| slotId | string | Yes | Slot identifier (e.g., "S1", "S2") |
| source | string | Yes | `ONLINE`, `WALK_IN`, `PAID`, `FOLLOW_UP`, `EMERGENCY` |

### Response (200 OK - Allocated)
```json
{
  "message": "Token allocated",
  "token": {
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "patientId": "P1",
    "doctorId": "D1",
    "slotId": "S1",
    "source": "ONLINE",
    "priority": 4,
    "status": "ALLOCATED",
    "createdAt": "2026-01-28T09:00:00.000Z",
    "scheduledTime": "2026-01-28T09:00:00Z"
  },
  "statusCode": 200
}
```

### Response (201 Created - Allocated with Preemption)
```json
{
  "message": "High priority token allocated, low priority moved to waitlist",
  "token": { ... },
  "statusCode": 201,
  "preempted": true,
  "preemptedToken": "550e8400-e29b-41d4-a716-446655440001"
}
```

### Response (202 Accepted - Waitlisted)
```json
{
  "message": "Slot full, token added to waitlist",
  "token": {
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "patientId": "P2",
    "status": "WAITLISTED",
    "priority": 5
  },
  "statusCode": 202
}
```

### Response (400 Bad Request - Validation Error)
```json
{
  "error": "Missing required fields: patientId, doctorId, slotId, source",
  "statusCode": 400
}
```

### Response (404 Not Found - Slot Not Found)
```json
{
  "error": "Slot not found",
  "statusCode": 404
}
```

### Status Codes
- `200` - Token allocated to slot
- `201` - Token allocated with preemption
- `202` - Token added to waitlist
- `400` - Missing/invalid fields
- `404` - Slot does not exist

### Priority System
| Source | Priority | Description |
|--------|----------|-------------|
| EMERGENCY | 1 | Highest - life-threatening |
| PAID | 2 | Premium/VIP patients |
| FOLLOW_UP | 3 | Existing patients returning |
| ONLINE | 4 | Pre-booked appointments |
| WALK_IN | 5 | Lowest - no prior booking |

### Behavior
- If slot has space: Token allocated immediately (200)
- If slot full and higher priority: Preempt lowest priority token (201)
- If slot full and lower priority: Add to waitlist (202)

---

## 3. Get Token Details

### Endpoint
```
GET /api/tokens/:tokenId
```

### Purpose
Retrieve details of a specific token by its ID.

### Request
```bash
curl http://localhost:3000/api/tokens/550e8400-e29b-41d4-a716-446655440000
```

### Response (200 OK)
```json
{
  "tokenId": "550e8400-e29b-41d4-a716-446655440000",
  "patientId": "P1",
  "doctorId": "D1",
  "slotId": "S1",
  "source": "ONLINE",
  "priority": 4,
  "status": "ALLOCATED",
  "createdAt": "2026-01-28T09:00:00.000Z",
  "scheduledTime": "2026-01-28T09:00:00Z"
}
```

### Status Codes
- `200` - Token found
- `404` - Token not found

---

## 4. Cancel Token

### Endpoint
```
POST /api/tokens/cancel
```

### Purpose
Cancel a token and automatically promote the highest-priority waitlisted patient if available.

### Request
```bash
curl -X POST http://localhost:3000/api/tokens/cancel \
  -H "Content-Type: application/json" \
  -d '{
    "tokenId": "550e8400-e29b-41d4-a716-446655440000"
  }'
```

### Request Body
| Field | Type | Required |
|-------|------|----------|
| tokenId | string | Yes |

### Response (200 OK - Cancelled, Promoted)
```json
{
  "message": "Token cancelled, next patient promoted from waitlist",
  "cancelledToken": {
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "CANCELLED"
  },
  "promotedToken": {
    "tokenId": "550e8400-e29b-41d4-a716-446655440001",
    "patientId": "P2",
    "status": "ALLOCATED"
  },
  "statusCode": 200
}
```

### Response (200 OK - Cancelled, No Promotion)
```json
{
  "message": "Token cancelled, no waitlist to promote",
  "cancelledToken": { ... },
  "statusCode": 200
}
```

### Status Codes
- `200` - Token cancelled
- `404` - Token not found
- `400` - Invalid token ID

---

## 5. Mark No-Show

### Endpoint
```
POST /api/tokens/no-show
```

### Purpose
Mark a token as NO_SHOW (patient didn't arrive). Removes from slot and promotes from waitlist like cancellation.

### Request
```bash
curl -X POST http://localhost:3000/api/tokens/no-show \
  -H "Content-Type: application/json" \
  -d '{
    "tokenId": "550e8400-e29b-41d4-a716-446655440000"
  }'
```

### Response (200 OK)
```json
{
  "message": "Token marked as NO_SHOW, waitlist promoted if available",
  "token": {
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "status": "NO_SHOW"
  },
  "statusCode": 200
}
```

### Status Codes
- `200` - Token marked as NO_SHOW
- `404` - Token not found

---

## 6. Emergency Allocation

### Endpoint
```
POST /api/tokens/emergency
```

### Purpose
Allocate an emergency token with highest priority (1). Always gets a slot, preempting others if needed.

### Request
```bash
curl -X POST http://localhost:3000/api/tokens/emergency \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "P_EMERG1",
    "doctorId": "D1",
    "slotId": "S1"
  }'
```

### Response (201 Created)
```json
{
  "message": "Emergency token allocated (preemption occurred)",
  "token": {
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "patientId": "P_EMERG1",
    "source": "EMERGENCY",
    "priority": 1,
    "status": "ALLOCATED"
  },
  "preempted": true,
  "preemptedToken": "550e8400-e29b-41d4-a716-446655440001",
  "statusCode": 201
}
```

### Status Codes
- `201` - Emergency token allocated (with preemption)
- `200` - Emergency token allocated (no preemption needed)
- `404` - Slot not found

---

## 7. Reschedule Token

### Endpoint
```
POST /api/tokens/reschedule
```

### Purpose
Move a token from one slot to another for the same or different doctor.

### Request
```bash
curl -X POST http://localhost:3000/api/tokens/reschedule \
  -H "Content-Type: application/json" \
  -d '{
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "newSlotId": "S2"
  }'
```

### Response (200 OK)
```json
{
  "message": "Token rescheduled successfully",
  "token": {
    "tokenId": "550e8400-e29b-41d4-a716-446655440000",
    "slotId": "S2",
    "status": "ALLOCATED"
  },
  "statusCode": 200
}
```

### Status Codes
- `200` - Token rescheduled
- `400` - Invalid input
- `404` - Token or slot not found

---

## 8. Get All Slots

### Endpoint
```
GET /api/slots
```

### Purpose
Get all slots across all doctors with their current status and patient lists.

### Request
```bash
curl http://localhost:3000/api/slots
```

### Response (200 OK)
```json
[
  {
    "slotId": "S1",
    "doctorId": "D1",
    "doctorName": "Dr. A",
    "time": "09-10",
    "capacity": 2,
    "allocatedCount": 2,
    "waitlistCount": 3,
    "allocatedPatients": [
      {
        "patientId": "P3",
        "source": "PAID",
        "priority": 2,
        "status": "ALLOCATED"
      },
      {
        "patientId": "P_EMERG1",
        "source": "EMERGENCY",
        "priority": 1,
        "status": "ALLOCATED"
      }
    ]
  },
  {
    "slotId": "S2",
    "doctorId": "D1",
    "time": "10-11",
    "capacity": 2,
    "allocatedCount": 2,
    "waitlistCount": 1,
    "allocatedPatients": [...]
  }
]
```

### Status Codes
- `200` - Slots retrieved

---

## 9. Get Specific Slot

### Endpoint
```
GET /api/slots/:slotId
```

### Purpose
Get detailed information about a specific slot including capacity, allocated count, and patient list.

### Request
```bash
curl http://localhost:3000/api/slots/S1
```

### Response (200 OK)
```json
{
  "slotId": "S1",
  "doctorId": "D1",
  "doctorName": "Dr. A",
  "time": "09-10",
  "capacity": 2,
  "allocatedCount": 2,
  "waitlistCount": 3,
  "allocatedPatients": [
    {
      "patientId": "P3",
      "source": "PAID",
      "priority": 2
    },
    {
      "patientId": "P_EMERG1",
      "source": "EMERGENCY",
      "priority": 1
    }
  ]
}
```

### Status Codes
- `200` - Slot found
- `404` - Slot not found

---

## 10. Get All Doctors

### Endpoint
```
GET /api/doctors
```

### Purpose
Get list of all doctors in the system.

### Request
```bash
curl http://localhost:3000/api/doctors
```

### Response (200 OK)
```json
[
  {
    "doctorId": "D1",
    "doctorName": "Dr. A",
    "specialization": "Cardiology"
  },
  {
    "doctorId": "D2",
    "doctorName": "Dr. B",
    "specialization": "Orthopedics"
  },
  {
    "doctorId": "D3",
    "doctorName": "Dr. C",
    "specialization": "Neurology"
  }
]
```

### Status Codes
- `200` - Doctors retrieved

---

## 11. Get Doctor's Slots

### Endpoint
```
GET /api/doctors/:doctorId/slots
```

### Purpose
Get all slots for a specific doctor with their status.

### Request
```bash
curl http://localhost:3000/api/doctors/D1/slots
```

### Response (200 OK)
```json
[
  {
    "slotId": "S1",
    "doctorId": "D1",
    "doctorName": "Dr. A",
    "time": "09-10",
    "capacity": 2,
    "allocatedCount": 2,
    "waitlistCount": 3,
    "allocatedPatients": [...]
  },
  {
    "slotId": "S2",
    "doctorId": "D1",
    "time": "10-11",
    "capacity": 2,
    "allocatedCount": 2,
    "waitlistCount": 1,
    "allocatedPatients": [...]
  }
]
```

### Status Codes
- `200` - Slots retrieved
- `404` - Doctor not found

---

## 12. Get Doctor's Statistics

### Endpoint
```
GET /api/doctors/:doctorId/stats
```

### Purpose
Get analytics and statistics for a specific doctor (tokens, allocation rate, etc.).

### Request
```bash
curl http://localhost:3000/api/doctors/D1/stats
```

### Response (200 OK)
```json
{
  "doctorId": "D1",
  "doctorName": "Dr. A",
  "totalSlots": 2,
  "totalTokens": 8,
  "allocatedTokens": 4,
  "waitlistedTokens": 3,
  "cancelledTokens": 0,
  "noShowTokens": 1,
  "allocationRate": 50,
  "status": {
    "ALLOCATED": 4,
    "WAITLISTED": 3,
    "CANCELLED": 0,
    "NO_SHOW": 1
  }
}
```

### Status Codes
- `200` - Stats retrieved
- `404` - Doctor not found

---

## 13. Get Patient History

### Endpoint
```
GET /api/patients/:patientId/history
```

### Purpose
Get all appointments/tokens for a specific patient with their status and history.

### Request
```bash
curl http://localhost:3000/api/patients/P1/history
```

### Response (200 OK)
```json
{
  "patientId": "P1",
  "totalTokens": 1,
  "tokens": [
    {
      "tokenId": "550e8400-e29b-41d4-a716-446655440000",
      "doctorId": "D1",
      "slotId": "S1",
      "source": "ONLINE",
      "priority": 4,
      "status": "ALLOCATED",
      "createdAt": "2026-01-28T09:00:00.000Z",
      "scheduledTime": "2026-01-28T09:00:00Z"
    }
  ]
}
```

### Status Codes
- `200` - History retrieved
- `404` - Patient not found

---

## 14. Get System Metrics

### Endpoint
```
GET /api/metrics
```

### Purpose
Get overall system statistics and health metrics.

### Request
```bash
curl http://localhost:3000/api/metrics
```

### Response (200 OK)
```json
{
  "summary": {
    "totalTokens": 15,
    "allocated": 10,
    "waitlisted": 4,
    "cancelled": 0,
    "noShow": 1
  },
  "events": {
    "preemptions": 4,
    "emergencies": 1,
    "cancellations": 0,
    "noShows": 1
  },
  "slotUtilization": {
    "S1": 100,
    "S2": 100,
    "S3": 100,
    "S4": 100,
    "S5": 100,
    "overall": 100
  },
  "sourceDistribution": {
    "ONLINE": 4,
    "WALK_IN": 5,
    "PAID": 2,
    "FOLLOW_UP": 3,
    "EMERGENCY": 1
  }
}
```

### Status Codes
- `200` - Metrics retrieved

---

## Error Response Format

All errors follow this format:

```json
{
  "error": "Error message describing what went wrong",
  "statusCode": 400
}
```

### Common Error Messages
- `"Missing required fields: patientId, doctorId, slotId, source"` - Missing field
- `"Invalid source. Must be one of: ONLINE, WALK_IN, PAID, FOLLOW_UP, EMERGENCY"` - Invalid source
- `"Slot not found"` - Doctor-slot combination doesn't exist
- `"Patient already has a token in this slot"` - Patient already allocated
- `"Invalid source format"` - Malformed request

---

## Testing All Endpoints

### Run Automated Tests
```bash
node test-api.js
```

### Quick Curl Tests
```bash
# Health check
curl http://localhost:3000/api/health

# Get all slots
curl http://localhost:3000/api/slots

# Allocate token
curl -X POST http://localhost:3000/api/tokens \
  -H "Content-Type: application/json" \
  -d '{"patientId":"P999","doctorId":"D2","slotId":"S3","source":"WALK_IN"}'

# Get doctor stats
curl http://localhost:3000/api/doctors/D1/stats

# Get system metrics
curl http://localhost:3000/api/metrics
```

---

## Response Time

All endpoints respond in **<1ms** (in-memory operations).

---

## Rate Limiting

None. System is designed for high throughput.

---

## Authentication

None. All endpoints are public (add JWT/OAuth for production).

---

**API Version:** 1.0  
**Last Updated:** January 28, 2026
