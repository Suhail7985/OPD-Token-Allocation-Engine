const { v4: uuidv4 } = require("uuid");
const store = require("../data/store");
const { getPriority, PRIORITY_MAP } = require("../utils/priority");

/**
 * Allocate token to a slot
 */
function allocateToken({ patientId, doctorId, slotId, source }) {
  // Validation
  if (!patientId || !doctorId || !slotId || !source) {
    return { error: "Missing required fields: patientId, doctorId, slotId, source", statusCode: 400 };
  }

  if (!PRIORITY_MAP[source]) {
    return { 
      error: `Invalid source. Must be one of: ${Object.keys(PRIORITY_MAP).join(", ")}`, 
      statusCode: 400 
    };
  }

  // Check if patient already has token in this slot
  const existingToken = store.tokens.find(
    t => t.patientId === patientId && t.slotId === slotId && t.status !== "CANCELLED" && t.status !== "NO_SHOW"
  );
  if (existingToken) {
    return { error: "Patient already has a token in this slot", statusCode: 400 };
  }

  const priority = getPriority(source);

  // Find slot
  const slot = store.slots.find(
    (s) => s.slotId === slotId && s.doctorId === doctorId
  );

  if (!slot) {
    return { error: "Slot not found", statusCode: 404 };
  }

  const token = {
    tokenId: uuidv4(),
    patientId,
    doctorId,
    slotId,
    source,
    priority,
    status: "ALLOCATED",
    createdAt: new Date().toISOString(),
    scheduledTime: slot.scheduledTime || `${slot.time}`
  };

  // Case 1: Slot has space
  if (slot.allocatedTokens.length < slot.capacity) {
    slot.allocatedTokens.push(token);
    store.tokens.push(token);
    return { 
      message: "Token allocated", 
      token,
      statusCode: 200,
      preempted: false
    };
  }

  // Case 2: Slot full → find lowest priority token
  let lowestPriorityToken = slot.allocatedTokens[0];

  for (let t of slot.allocatedTokens) {
    if (t.priority > lowestPriorityToken.priority) {
      lowestPriorityToken = t;
    }
  }

  // If new token has higher priority
  if (priority < lowestPriorityToken.priority) {
    // Remove lowest priority token
    slot.allocatedTokens = slot.allocatedTokens.filter(
      (t) => t.tokenId !== lowestPriorityToken.tokenId
    );

    lowestPriorityToken.status = "WAITLISTED";

    // Add removed token to waitlist
    if (!store.waitlists[slotId]) {
      store.waitlists[slotId] = [];
    }
    store.waitlists[slotId].push(lowestPriorityToken);
    
    // Track preemption metric
    store.metrics.preemptionCount = (store.metrics.preemptionCount || 0) + 1;

    // Add new token
    slot.allocatedTokens.push(token);
    store.tokens.push(token);

    return {
      message: "High priority token allocated, low priority moved to waitlist",
      token,
      statusCode: 201,
      preempted: true,
      preemptedToken: lowestPriorityToken.tokenId
    };
  }

  // Case 3: Lower priority → waitlist
  token.status = "WAITLISTED";
  if (!store.waitlists[slotId]) {
    store.waitlists[slotId] = [];
  }
  store.waitlists[slotId].push(token);
  store.tokens.push(token);

  return { 
    message: "Slot full, token waitlisted", 
    token,
    statusCode: 202,
    preempted: false
  };
}

/**
 * Cancel token and promote from waitlist
 */
function cancelToken(tokenId) {
  if (!tokenId) {
    return { error: "tokenId required", statusCode: 400 };
  }

  const token = store.tokens.find((t) => t.tokenId === tokenId);
  if (!token) {
    return { error: "Token not found", statusCode: 404 };
  }

  if (token.status === "CANCELLED") {
    return { error: "Token already cancelled", statusCode: 400 };
  }

  token.status = "CANCELLED";
  store.metrics.cancellationCount = (store.metrics.cancellationCount || 0) + 1;

  const slot = store.slots.find((s) => s.slotId === token.slotId);
  if (slot) {
    slot.allocatedTokens = slot.allocatedTokens.filter(
      (t) => t.tokenId !== tokenId
    );
  }

  // Promote from waitlist
  const waitlist = store.waitlists[token.slotId];
  let promotedToken = null;
  
  if (waitlist && waitlist.length > 0) {
    waitlist.sort((a, b) => a.priority - b.priority);
    promotedToken = waitlist.shift();
    promotedToken.status = "ALLOCATED";
    if (slot) {
      slot.allocatedTokens.push(promotedToken);
    }
  }

  return { 
    message: "Token cancelled", 
    statusCode: 200,
    promotedToken: promotedToken ? promotedToken.tokenId : null
  };
}

/**
 * Mark token as no-show
 */
function markNoShow(tokenId) {
  if (!tokenId) {
    return { error: "tokenId required", statusCode: 400 };
  }

  const token = store.tokens.find((t) => t.tokenId === tokenId);
  if (!token) {
    return { error: "Token not found", statusCode: 404 };
  }

  token.status = "NO_SHOW";
  store.metrics.noShowCount = (store.metrics.noShowCount || 0) + 1;

  const slot = store.slots.find((s) => s.slotId === token.slotId);
  if (slot) {
    slot.allocatedTokens = slot.allocatedTokens.filter(
      (t) => t.tokenId !== tokenId
    );
  }

  // Promote from waitlist
  const waitlist = store.waitlists[token.slotId];
  let promotedToken = null;
  
  if (waitlist && waitlist.length > 0) {
    waitlist.sort((a, b) => a.priority - b.priority);
    promotedToken = waitlist.shift();
    promotedToken.status = "ALLOCATED";
    if (slot) {
      slot.allocatedTokens.push(promotedToken);
    }
  }

  return { 
    message: "Token marked as no-show", 
    statusCode: 200,
    promotedToken: promotedToken ? promotedToken.tokenId : null
  };
}

/**
 * Reschedule token to different slot
 */
function rescheduleToken(tokenId, newSlotId) {
  if (!tokenId || !newSlotId) {
    return { error: "tokenId and newSlotId required", statusCode: 400 };
  }

  const token = store.tokens.find((t) => t.tokenId === tokenId);
  if (!token) {
    return { error: "Token not found", statusCode: 404 };
  }

  const newSlot = store.slots.find((s) => s.slotId === newSlotId);
  if (!newSlot) {
    return { error: "New slot not found", statusCode: 404 };
  }

  const oldSlot = store.slots.find((s) => s.slotId === token.slotId);
  if (!oldSlot) {
    return { error: "Old slot not found", statusCode: 404 };
  }

  // Remove from old slot
  oldSlot.allocatedTokens = oldSlot.allocatedTokens.filter(
    (t) => t.tokenId !== tokenId
  );

  // Promote from old slot's waitlist
  const oldWaitlist = store.waitlists[token.slotId];
  if (oldWaitlist && oldWaitlist.length > 0) {
    oldWaitlist.sort((a, b) => a.priority - b.priority);
    const promoted = oldWaitlist.shift();
    promoted.status = "ALLOCATED";
    oldSlot.allocatedTokens.push(promoted);
  }

  // Update token
  token.slotId = newSlotId;
  token.status = "ALLOCATED";

  // Try to allocate to new slot
  if (newSlot.allocatedTokens.length < newSlot.capacity) {
    newSlot.allocatedTokens.push(token);
    return { 
      message: "Token rescheduled successfully", 
      token,
      statusCode: 200
    };
  } else {
    // New slot full, add to waitlist
    token.status = "WAITLISTED";
    if (!store.waitlists[newSlotId]) {
      store.waitlists[newSlotId] = [];
    }
    store.waitlists[newSlotId].push(token);
    return { 
      message: "Token rescheduled but added to new slot's waitlist", 
      token,
      statusCode: 202
    };
  }
}

/**
 * Get patient history
 */
function getPatientHistory(patientId) {
  if (!patientId) {
    return { error: "patientId required", statusCode: 400 };
  }

  const patientTokens = store.tokens.filter((t) => t.patientId === patientId);
  
  return {
    patientId,
    tokens: patientTokens,
    statusCode: 200
  };
}

/**
 * Get doctor statistics
 */
function getDoctorStats(doctorId) {
  if (!doctorId) {
    return { error: "doctorId required", statusCode: 400 };
  }

  const doctorSlots = store.slots.filter((s) => s.doctorId === doctorId);
  const doctorTokens = store.tokens.filter((t) => t.doctorId === doctorId);

  const allocatedCount = doctorTokens.filter((t) => t.status === "ALLOCATED").length;
  const completedCount = doctorTokens.filter((t) => t.status === "COMPLETED").length;
  const cancelledCount = doctorTokens.filter((t) => t.status === "CANCELLED").length;
  const noShowCount = doctorTokens.filter((t) => t.status === "NO_SHOW").length;

  return {
    doctorId,
    totalSlots: doctorSlots.length,
    totalTokens: doctorTokens.length,
    allocated: allocatedCount,
    completed: completedCount,
    cancelled: cancelledCount,
    noShow: noShowCount,
    statusCode: 200
  };
}

module.exports = {
  allocateToken,
  cancelToken,
  markNoShow,
  rescheduleToken,
  getPatientHistory,
  getDoctorStats
};
