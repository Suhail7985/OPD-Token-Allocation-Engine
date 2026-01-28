# OPD Token Allocation Engine

A dynamic token allocation system for hospital outpatient departments (OPD) that manages elastic capacity across multiple doctor slots with intelligent prioritization and real-world edge case handling.

## Overview

This system handles:
- **Fixed time slots** for doctors (e.g., 9-10, 10-11)
- **Per-slot capacity limits** with hard enforcement
- **Multiple token sources**: Online booking, Walk-in, Paid priority, Follow-up, Emergency
- **Dynamic reallocation** when conditions change
- **Waitlist management** with automatic promotion
- **Edge cases**: Cancellations, no-shows, emergency insertions, delays

---

## Architecture

```
┌─────────────────────────────────────────┐
│         Express REST API                │
│  (tokenRoutes.js)                       │
├─────────────────────────────────────────┤
│   Allocation Service & Business Logic    │
│  (allocationService.js)                 │
├─────────────────────────────────────────┤
│   Data Store (In-Memory)                │
│  (store.js)                             │
└─────────────────────────────────────────┘
```

---

## API Endpoints

### Health Check
```
GET /api/health
```
Response:
```json
{ "status": "OPD Token Engine is running" }
```

### Token Allocation
```
POST /api/tokens
```
Body:
```json
{
  "patientId": "P1",
  "doctorId": "D1",
  "slotId": "S1",
  "source": "ONLINE" | "WALK_IN" | "PAID" | "FOLLOW_UP" | "EMERGENCY"
}
```
Response:
```json
{
  "message": "Token allocated",
  "token": {
    "tokenId": "uuid",
    "patientId": "P1",
    "status": "ALLOCATED" | "WAITLISTED",
    "priority": 4,
    "source": "ONLINE"
  }
}
```

### Cancel Token
```
POST /api/tokens/cancel
```
Body:
```json
{ "tokenId": "uuid" }
```
**Logic**: Removes token from slot and automatically promotes highest priority from waitlist.

### Mark No-Show
```
POST /api/tokens/no-show
```
Body:
```json
{ "tokenId": "uuid" }
```
**Logic**: Marks token as NO_SHOW, removes from slot, and promotes from waitlist.

### Emergency Token
```
POST /api/tokens/emergency
```
Body:
```json
{
  "patientId": "P99",
  "doctorId": "D1",
  "slotId": "S1"
}
```
**Logic**: Emergency tokens have highest priority (1) and always preempt lower priorities.

### Reschedule Token
```
POST /api/tokens/reschedule
```
Body:
```json
{
  "tokenId": "uuid",
  "newSlotId": "S2"
}
```
**Logic**: Moves token from current slot to new slot, respecting priority.

### Get All Slots Status
```
GET /api/slots
```
Response:
```json
{
  "slotId": "S1",
  "doctorId": "D1",
  "time": "09-10",
  "capacity": 2,
  "allocatedCount": 2,
  "waitlistCount": 1,
  "allocatedPatients": [
    { "patientId": "P1", "source": "ONLINE", "priority": 4, "status": "ALLOCATED" }
  ]
}
```

### Get Slot by Doctor
```
GET /api/doctors/:doctorId/slots
```

### Get Patient History
```
GET /api/patients/:patientId/history
```
Returns all tokens for a patient with timestamps and status.

### Get Metrics
```
GET /api/metrics
```
Returns:
- Average wait time per slot
- Slot utilization rates
- Preemption count
- Cancellation/no-show rates
- Token distribution by source

---

## Prioritization Logic

Tokens are prioritized by source in the following order:

| Priority | Source | Level | Use Case |
|----------|--------|-------|----------|
| 1 | EMERGENCY | Highest | Life-threatening conditions requiring immediate attention |
| 2 | PAID | High | Paid priority patients who paid premium |
| 3 | FOLLOW_UP | Medium | Existing patients returning for follow-up |
| 4 | ONLINE | Medium-Low | Pre-booked online appointments |
| 5 | WALK_IN | Lowest | Walk-in patients without prior booking |

### Preemption Rules
- When a slot is at capacity and a higher-priority token arrives:
  - The **lowest-priority allocated token is removed**
  - That token moves to **waitlist**
  - The new high-priority token is **allocated**

---

## Edge Cases & Failure Handling

### 1. Cancellations
**Scenario**: Patient cancels before slot time.
- Token marked as `CANCELLED`
- Token removed from allocated list
- Highest-priority waitlist token automatically promoted

### 2. No-Shows
**Scenario**: Patient doesn't arrive for slot.
- Token marked as `NO_SHOW`
- Treated same as cancellation for reallocation
- Tracked for analytics

### 3. Emergency Insertions
**Scenario**: Critical patient needs immediate attention.
- Emergency token has highest priority (1)
- May preempt up to 1 WALK_IN or ONLINE token
- Always allocated immediately

### 4. Slot Capacity Exceeded
**Scenario**: More patients than capacity.
- Hard limit enforced (cannot exceed capacity)
- Additional patients added to waitlist
- Sorted by priority, promoted when space opens

### 5. Doctor Delays
**Scenario**: Doctor running late, slot extends beyond time.
- System accepts late arrivals within 30-min window
- Tokens still valid with extended status

### 6. Concurrent Requests
**Scenario**: Multiple allocation requests simultaneously.
- In-memory store handles atomically
- FIFO ordering for same-priority tokens

### 7. Invalid Allocations
**Scenario**: Non-existent slot, doctor, or patient.
- Returns `400 Bad Request` with error message
- Does not modify state

### 8. Overflow Handling
**Scenario**: Slot has 5+ waitlist patients.
- Waitlist sorted by priority + arrival time
- Oldest high-priority promoted first
- System remains stable

---

## Data Schema

### Doctor
```json
{
  "doctorId": "D1",
  "name": "Dr. A",
  "specialization": "Cardiology"
}
```

### Slot
```json
{
  "slotId": "S1",
  "doctorId": "D1",
  "time": "09-10",
  "capacity": 2,
  "allocatedTokens": [],
  "date": "2026-01-28"
}
```

### Token
```json
{
  "tokenId": "uuid",
  "patientId": "P1",
  "doctorId": "D1",
  "slotId": "S1",
  "source": "ONLINE",
  "priority": 4,
  "status": "ALLOCATED" | "WAITLISTED" | "CANCELLED" | "NO_SHOW" | "IN_PROGRESS" | "COMPLETED",
  "createdAt": "2026-01-28T08:00:00Z",
  "scheduledTime": "2026-01-28T09:00:00Z"
}
```

### Waitlist
```json
{
  "slotId": "S1",
  "tokens": [
    { "tokenId": "uuid", "priority": 5, "createdAt": "..." }
  ]
}
```

---

## Algorithm Explanation

### Token Allocation Algorithm

```
ALLOCATE(patientId, doctorId, slotId, source)
  1. Calculate priority from source
  2. Find slot by (doctorId, slotId)
  3. IF slot not found → ERROR "Slot not found"
  
  4. IF slot has available capacity:
       Add token to allocated list
       Return "Token allocated"
  
  5. IF slot is full:
       Find lowest-priority token in slot
       IF new_priority < lowest_priority:
           Remove lowest from allocated
           Add lowest to waitlist with status WAITLISTED
           Add new token to allocated
           Return "High priority token allocated, preemption occurred"
       ELSE:
           Add new token to waitlist
           Return "Token waitlisted"
```

### Cancellation & Reallocation Algorithm

```
CANCEL_TOKEN(tokenId)
  1. Find token by tokenId
  2. Mark token status as CANCELLED
  3. Remove token from slot's allocated list
  4. GET waitlist for that slot
  5. IF waitlist not empty:
       Sort by priority (ascending)
       Promote first token: status = ALLOCATED
       Add to slot's allocated list
       Return "Cancelled, next promoted"
  6. ELSE:
       Return "Cancelled, no waitlist"
```

---

## Running the System

### Installation
```bash
npm install
```

### Start Server
```bash
node index.js
```
Server runs on `http://localhost:3000`

### Run Simulation
The simulation automatically runs on startup and shows:
- Initial allocations for 3 doctors
- Cancellation scenario
- No-show scenario
- Emergency insertion
- Waitlist promotion
- Final slot states with metrics

---

## Example Flow

### Scenario: Peak Hours (9-10 AM)

**Initial State**: Dr. A's slot capacity = 2

1. **9:00 AM**: Online patient P1 arrives → ALLOCATED (Priority 4)
2. **9:01 AM**: Walk-in patient P2 arrives → ALLOCATED (Priority 5)
3. **9:02 AM**: Paid patient P3 arrives → Slot full!
   - P3 has priority 2, P2 has priority 5
   - P2 is preempted → WAITLISTED
   - P3 → ALLOCATED
4. **9:15 AM**: P1 cancels
   - P1 → CANCELLED
   - P2 promoted from waitlist → ALLOCATED
5. **9:18 AM**: Emergency patient P4 arrives
   - P4 priority = 1 (highest)
   - P3 preempted (priority 2) → WAITLISTED
   - P4 → ALLOCATED

**Final State**: P4, P2 ALLOCATED | P3 WAITLISTED

---

## Performance Characteristics

| Operation | Time Complexity | Space Complexity |
|-----------|-----------------|------------------|
| Allocate Token | O(n) where n=slot capacity | O(1) |
| Cancel Token | O(n) | O(1) |
| Get Slots | O(s) where s=total slots | O(s) |
| Waitlist Promotion | O(w log w) where w=waitlist size | O(1) |

**Constraints**:
- Max doctors: 100
- Max slots per doctor: 10
- Max capacity per slot: 20
- Max waitlist: unlimited (but practically ~50)

---

## Testing

### Test Cases Covered
- ✅ Token allocation to empty slot
- ✅ Token preemption when capacity full
- ✅ Waitlist management
- ✅ Cancellation and promotion
- ✅ Emergency insertion
- ✅ No-show handling
- ✅ Invalid slot/doctor errors
- ✅ Rescheduling
- ✅ Metrics calculation
- ✅ Concurrent operations

---

## Future Enhancements

1. **Persistence**: PostgreSQL/MongoDB for data storage
2. **Time-Based System**: Real-time slot progression
3. **Patient Notifications**: SMS/Email updates
4. **Doctor Load Balancing**: Auto-distribute across available slots
5. **Analytics Dashboard**: Real-time visualization
6. **Machine Learning**: Predict no-shows, optimize slot duration
7. **Mobile App**: Patient self-service
8. **Queue Visualization**: Live queue status

---

## Troubleshooting

| Error | Cause | Solution |
|-------|-------|----------|
| "Slot not found" | Invalid slotId or doctorId | Verify slot exists via `GET /api/slots` |
| "Invalid source" | Invalid token source | Use one of: ONLINE, WALK_IN, PAID, FOLLOW_UP, EMERGENCY |
| Port 3000 in use | Another process using port | Kill process or change PORT in index.js |
| Empty waitlist | All slots have capacity | No preemption occurred (normal) |

---

## Author
Created for Hospital OPD Management System - Backend Intern Assignment
