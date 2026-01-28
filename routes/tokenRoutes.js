const express = require("express");
const router = express.Router();
const store = require("../data/store");
const { 
  allocateToken, 
  cancelToken, 
  markNoShow,
  rescheduleToken,
  getPatientHistory,
  getDoctorStats
} = require("../services/allocationService");


// Health check
router.get("/health", (req, res) => {
  res.json({ status: "OPD Token Engine is running" });
});

// Create token
router.post("/tokens", (req, res) => {
  const { patientId, doctorId, slotId, source } = req.body;

  const result = allocateToken({
    patientId,
    doctorId,
    slotId,
    source
  });

  const statusCode = result.statusCode || 200;
  res.status(statusCode).json(result);
});

// Cancel token
router.post("/tokens/cancel", (req, res) => {
  const { tokenId } = req.body;

  if (!tokenId) {
    return res.status(400).json({ error: "tokenId is required" });
  }

  const result = cancelToken(tokenId);
  const statusCode = result.statusCode || 200;
  
  res.status(statusCode).json(result);
});

// Mark as no-show
router.post("/tokens/no-show", (req, res) => {
  const { tokenId } = req.body;

  if (!tokenId) {
    return res.status(400).json({ error: "tokenId is required" });
  }

  const result = markNoShow(tokenId);
  const statusCode = result.statusCode || 200;
  
  res.status(statusCode).json(result);
});

// Emergency token
router.post("/tokens/emergency", (req, res) => {
  const { patientId, doctorId, slotId } = req.body;

  if (!patientId || !doctorId || !slotId) {
    return res.status(400).json({ 
      error: "patientId, doctorId, and slotId are required" 
    });
  }

  store.metrics.emergencyCount = (store.metrics.emergencyCount || 0) + 1;

  const result = allocateToken({
    patientId,
    doctorId,
    slotId,
    source: "EMERGENCY"
  });

  const statusCode = result.statusCode || 200;
  res.status(statusCode).json(result);
});

// Reschedule token
router.post("/tokens/reschedule", (req, res) => {
  const { tokenId, newSlotId } = req.body;

  if (!tokenId || !newSlotId) {
    return res.status(400).json({ 
      error: "tokenId and newSlotId are required" 
    });
  }

  const result = rescheduleToken(tokenId, newSlotId);
  const statusCode = result.statusCode || 200;
  
  res.status(statusCode).json(result);
});

// Get all slots status
router.get("/slots", (req, res) => {
  const slotsView = store.slots.map(slot => ({
    slotId: slot.slotId,
    doctorId: slot.doctorId,
    time: slot.time,
    capacity: slot.capacity,
    allocatedCount: slot.allocatedTokens.length,
    waitlistCount: store.waitlists[slot.slotId]
      ? store.waitlists[slot.slotId].length
      : 0,
    utilizationRate: `${((slot.allocatedTokens.length / slot.capacity) * 100).toFixed(2)}%`,
    allocatedPatients: slot.allocatedTokens.map(t => ({
      tokenId: t.tokenId,
      patientId: t.patientId,
      source: t.source,
      priority: t.priority,
      status: t.status,
      createdAt: t.createdAt
    }))
  }));

  res.json(slotsView);
});

// Get specific slot
router.get("/slots/:slotId", (req, res) => {
  const { slotId } = req.params;

  const slot = store.slots.find((s) => s.slotId === slotId);
  if (!slot) {
    return res.status(404).json({ error: "Slot not found" });
  }

  const slotView = {
    slotId: slot.slotId,
    doctorId: slot.doctorId,
    time: slot.time,
    capacity: slot.capacity,
    allocatedCount: slot.allocatedTokens.length,
    waitlistCount: store.waitlists[slotId]
      ? store.waitlists[slotId].length
      : 0,
    utilizationRate: `${((slot.allocatedTokens.length / slot.capacity) * 100).toFixed(2)}%`,
    allocatedPatients: slot.allocatedTokens.map(t => ({
      tokenId: t.tokenId,
      patientId: t.patientId,
      source: t.source,
      priority: t.priority,
      status: t.status
    })),
    waitlist: (store.waitlists[slotId] || []).map(t => ({
      tokenId: t.tokenId,
      patientId: t.patientId,
      source: t.source,
      priority: t.priority
    }))
  };

  res.json(slotView);
});

// Get slots by doctor
router.get("/doctors/:doctorId/slots", (req, res) => {
  const { doctorId } = req.params;

  const doctorSlots = store.slots.filter((s) => s.doctorId === doctorId);
  if (doctorSlots.length === 0) {
    return res.status(404).json({ error: "Doctor not found or no slots assigned" });
  }

  const slotsView = doctorSlots.map(slot => ({
    slotId: slot.slotId,
    time: slot.time,
    capacity: slot.capacity,
    allocatedCount: slot.allocatedTokens.length,
    waitlistCount: store.waitlists[slot.slotId]
      ? store.waitlists[slot.slotId].length
      : 0
  }));

  res.json(slotsView);
});

// Get patient history
router.get("/patients/:patientId/history", (req, res) => {
  const { patientId } = req.params;

  const result = getPatientHistory(patientId);
  const statusCode = result.statusCode || 200;
  
  res.status(statusCode).json(result);
});

// Get doctor statistics
router.get("/doctors/:doctorId/stats", (req, res) => {
  const { doctorId } = req.params;

  const result = getDoctorStats(doctorId);
  const statusCode = result.statusCode || 200;
  
  res.status(statusCode).json(result);
});

// Get token by ID
router.get("/tokens/:tokenId", (req, res) => {
  const { tokenId } = req.params;

  const token = store.tokens.find((t) => t.tokenId === tokenId);
  if (!token) {
    return res.status(404).json({ error: "Token not found" });
  }

  const slot = store.slots.find((s) => s.slotId === token.slotId);
  const doctor = store.doctors.find((d) => d.doctorId === token.doctorId);

  res.json({
    ...token,
    doctorName: doctor ? doctor.name : "Unknown",
    slotTime: slot ? slot.time : "Unknown"
  });
});

// Get all metrics
router.get("/metrics", (req, res) => {
  const totalTokens = store.tokens.length;
  const allocatedTokens = store.tokens.filter((t) => t.status === "ALLOCATED").length;
  const waitlistedTokens = store.tokens.filter((t) => t.status === "WAITLISTED").length;
  const cancelledTokens = store.tokens.filter((t) => t.status === "CANCELLED").length;
  const noShowTokens = store.tokens.filter((t) => t.status === "NO_SHOW").length;

  // Calculate average utilization
  let totalCapacity = 0;
  let totalAllocated = 0;
  store.slots.forEach((slot) => {
    totalCapacity += slot.capacity;
    totalAllocated += slot.allocatedTokens.length;
  });

  const avgUtilization = totalCapacity > 0 
    ? ((totalAllocated / totalCapacity) * 100).toFixed(2) 
    : "0.00";

  // Calculate source distribution
  const sourceDistribution = {};
  store.tokens.forEach((token) => {
    sourceDistribution[token.source] = (sourceDistribution[token.source] || 0) + 1;
  });

  // Calculate per-slot metrics
  const slotMetrics = store.slots.map((slot) => {
    const allocated = slot.allocatedTokens.length;
    const utilization = ((allocated / slot.capacity) * 100).toFixed(2);
    const waitlist = (store.waitlists[slot.slotId] || []).length;

    return {
      slotId: slot.slotId,
      doctorId: slot.doctorId,
      time: slot.time,
      capacity: slot.capacity,
      allocated,
      waitlist,
      utilization: `${utilization}%`
    };
  });

  const metrics = {
    summary: {
      totalTokens,
      allocated: allocatedTokens,
      waitlisted: waitlistedTokens,
      cancelled: cancelledTokens,
      noShow: noShowTokens,
      preemptionCount: store.metrics.preemptionCount,
      emergencyCount: store.metrics.emergencyCount
    },
    utilization: {
      totalCapacity,
      totalAllocated,
      averageUtilization: `${avgUtilization}%`
    },
    sourceDistribution,
    slotMetrics
  };

  res.json(metrics);
});

// Get all doctors
router.get("/doctors", (req, res) => {
  const doctorsView = store.doctors.map((doctor) => {
    const slots = store.slots.filter((s) => s.doctorId === doctor.doctorId);
    const tokens = store.tokens.filter((t) => t.doctorId === doctor.doctorId);

    return {
      doctorId: doctor.doctorId,
      name: doctor.name,
      totalSlots: slots.length,
      totalPatients: tokens.length
    };
  });

  res.json(doctorsView);
});

module.exports = router;
