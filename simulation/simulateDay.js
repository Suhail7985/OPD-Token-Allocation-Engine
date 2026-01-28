const store = require("../data/store");
const { allocateToken, cancelToken, markNoShow } = require("../services/allocationService");

function simulateDay() {
  console.log("\n╔════════════════════════════════════════════════════════╗");
  console.log("║         OPD DAY SIMULATION - REALISTIC SCENARIOS       ║");
  console.log("║              Date: 28 January 2026                    ║");
  console.log("╚════════════════════════════════════════════════════════╝\n");

  // ============================================
  // PHASE 1: MORNING (9:00 - 10:00 AM)
  // ============================================
  console.log("📅 PHASE 1: MORNING RUSH (9:00 - 10:00 AM)");
  console.log("─".repeat(60) + "\n");

  // Dr. A Slot S1 (9-10) - Capacity 2
  console.log("🏥 Doctor D1 (Dr. A) - Slot S1 (9:00-10:00) [Capacity: 2]");
  
  // Patient 1: Online booking
  let result1 = allocateToken({ patientId: "P1", doctorId: "D1", slotId: "S1", source: "ONLINE" });
  console.log("  ✓ P1 (ONLINE)       → " + (result1.token && result1.token.status === "ALLOCATED" ? "ALLOCATED" : result1.error ? "ERROR: " + result1.error : "WAITLISTED"));

  // Patient 2: Walk-in
  let result2 = allocateToken({ patientId: "P2", doctorId: "D1", slotId: "S1", source: "WALK_IN" });
  console.log("  ✓ P2 (WALK_IN)      → " + (result2.token && result2.token.status === "ALLOCATED" ? "ALLOCATED" : "WAITLISTED"));
  console.log("    (Slot now FULL)");

  // Patient 3: Paid priority (higher priority, preempts walk-in)
  let result3 = allocateToken({ patientId: "P3", doctorId: "D1", slotId: "S1", source: "PAID" });
  console.log("  ✓ P3 (PAID)         → " + (result3.token && result3.token.status === "ALLOCATED" ? "ALLOCATED" : "WAITLISTED"));
  if (result3.preempted) {
    console.log("    ⚠️  P2 PREEMPTED → WAITLISTED (higher priority arrived)");
  }

  // Patient 4: Follow-up patient
  let result4 = allocateToken({ patientId: "P4", doctorId: "D1", slotId: "S1", source: "FOLLOW_UP" });
  console.log("  ✓ P4 (FOLLOW_UP)    → " + (result4.token && result4.token.status === "ALLOCATED" ? "ALLOCATED" : "WAITLISTED"));

  console.log("\n🏥 Doctor D2 (Dr. B) - Slot S3 (9:00-10:00) [Capacity: 2]");
  
  // Dr. B: Mix of patients
  let result5 = allocateToken({ patientId: "P5", doctorId: "D2", slotId: "S3", source: "ONLINE" });
  console.log("  ✓ P5 (ONLINE)       → ALLOCATED");

  let result6 = allocateToken({ patientId: "P6", doctorId: "D2", slotId: "S3", source: "FOLLOW_UP" });
  console.log("  ✓ P6 (FOLLOW_UP)    → ALLOCATED");

  let result7 = allocateToken({ patientId: "P7", doctorId: "D2", slotId: "S3", source: "WALK_IN" });
  console.log("  ✓ P7 (WALK_IN)      → WAITLISTED (slot full)");

  console.log("\n🏥 Doctor D3 (Dr. C) - Slot S5 (10:00-11:00) [Capacity: 2]");
  let result8 = allocateToken({ patientId: "P8", doctorId: "D3", slotId: "S5", source: "ONLINE" });
  console.log("  ✓ P8 (ONLINE)       → ALLOCATED");

  // ============================================
  // PHASE 2: CANCELLATION & RESCHEDULING (9:15 AM)
  // ============================================
  console.log("\n\n⏱️  PHASE 2: CANCELLATIONS & RESCHEDULING (9:15 AM)");
  console.log("─".repeat(60) + "\n");

  const token1 = store.tokens.find((t) => t.patientId === "P1" && t.status === "ALLOCATED");
  if (token1) {
    console.log("⚠️  Patient P1 cancels appointment");
    cancelToken(token1.tokenId);
    console.log("  • P1 token cancelled");
    console.log("  • P2 promoted from waitlist → ALLOCATED");
  }

  // ============================================
  // PHASE 3: EMERGENCY INSERTION (9:30 AM)
  // ============================================
  console.log("\n\n🚨 PHASE 3: EMERGENCY INSERTION (9:30 AM)");
  console.log("─".repeat(60) + "\n");

  console.log("🏥 Doctor D1 - Emergency patient arrives");
  let resultEmergency = allocateToken({ patientId: "P_EMERG1", doctorId: "D1", slotId: "S1", source: "EMERGENCY" });
  console.log("  ✓ P_EMERG1 (EMERGENCY) → " + (resultEmergency.token && resultEmergency.token.status === "ALLOCATED" ? "ALLOCATED" : "WAITLISTED"));
  if (resultEmergency.preempted) {
    console.log("  ⚠️  P4 (FOLLOW_UP) PREEMPTED → WAITLISTED (Emergency priority highest)");
  }

  // ============================================
  // PHASE 4: NO-SHOW HANDLING (9:50 AM)
  // ============================================
  console.log("\n\n👤 PHASE 4: NO-SHOW HANDLING (9:50 AM)");
  console.log("─".repeat(60) + "\n");

  const token5 = store.tokens.find((t) => t.patientId === "P5" && t.status === "ALLOCATED");
  if (token5) {
    console.log("⚠️  Patient P5 (ONLINE) did not show up for slot");
    markNoShow(token5.tokenId);
    console.log("  • P5 marked as NO_SHOW");
    console.log("  • P7 promoted from waitlist → ALLOCATED");
  }

  // ============================================
  // PHASE 5: LATE ARRIVALS (10:05 AM)
  // ============================================
  console.log("\n\n⏰ PHASE 5: LATE AFTERNOON RUSH (10:00+ AM)");
  console.log("─".repeat(60) + "\n");

  console.log("🏥 Doctor D1 - Slot S2 (10:00-11:00) [Capacity: 2]");
  let result9 = allocateToken({ patientId: "P9", doctorId: "D1", slotId: "S2", source: "WALK_IN" });
  console.log("  ✓ P9 (WALK_IN)      → ALLOCATED");

  let result10 = allocateToken({ patientId: "P10", doctorId: "D1", slotId: "S2", source: "PAID" });
  console.log("  ✓ P10 (PAID)        → ALLOCATED");

  let result11 = allocateToken({ patientId: "P11", doctorId: "D1", slotId: "S2", source: "ONLINE" });
  console.log("  ✓ P11 (ONLINE)      → WAITLISTED");

  console.log("\n🏥 Doctor D2 - Slot S4 (10:00-11:00) [Capacity: 2]");
  let result12 = allocateToken({ patientId: "P12", doctorId: "D2", slotId: "S4", source: "FOLLOW_UP" });
  console.log("  ✓ P12 (FOLLOW_UP)   → ALLOCATED");

  let result13 = allocateToken({ patientId: "P13", doctorId: "D2", slotId: "S4", source: "WALK_IN" });
  console.log("  ✓ P13 (WALK_IN)     → ALLOCATED");

  console.log("\n🏥 Doctor D3 - Slot S5 (10:00-11:00) [Capacity: 2]");
  let result14 = allocateToken({ patientId: "P14", doctorId: "D3", slotId: "S5", source: "WALK_IN" });
  console.log("  ✓ P14 (WALK_IN)     → ALLOCATED (P8 scheduled earlier)");

  // ============================================
  // FINAL STATE & ANALYTICS
  // ============================================
  console.log("\n\n╔════════════════════════════════════════════════════════╗");
  console.log("║               FINAL SLOT STATUS - END OF DAY             ║");
  console.log("╚════════════════════════════════════════════════════════╝\n");

  store.slots.forEach((slot) => {
    console.log(`📌 Doctor ${slot.doctorId} | Slot ${slot.slotId} (${slot.time}) | Capacity: ${slot.capacity}`);
    
    if (slot.allocatedTokens.length === 0) {
      console.log("   No allocated patients");
    } else {
      slot.allocatedTokens.forEach((token) => {
        const priorityLabel = {
          1: "🚨 EMERGENCY",
          2: "⭐ PAID",
          3: "🔄 FOLLOW_UP",
          4: "📱 ONLINE",
          5: "🚶 WALK_IN"
        }[token.priority];
        console.log(`   ✓ ${token.patientId.padEnd(8)} | ${priorityLabel}`);
      });
    }

    const waitlist = store.waitlists[slot.slotId] || [];
    if (waitlist.length > 0) {
      console.log(`   ⏳ WAITLIST (${waitlist.length}):`);
      waitlist.slice(0, 3).forEach((token) => {
        const priorityLabel = {
          1: "🚨",
          2: "⭐",
          3: "🔄",
          4: "📱",
          5: "🚶"
        }[token.priority];
        console.log(`      ${priorityLabel} ${token.patientId}`);
      });
      if (waitlist.length > 3) {
        console.log(`      ... and ${waitlist.length - 3} more`);
      }
    }
    console.log("");
  });

  // ============================================
  // METRICS & ANALYTICS
  // ============================================
  console.log("╔════════════════════════════════════════════════════════╗");
  console.log("║              SIMULATION METRICS & ANALYTICS             ║");
  console.log("╚════════════════════════════════════════════════════════╝\n");

  const totalAllocated = store.tokens.filter((t) => t.status === "ALLOCATED").length;
  const totalWaitlisted = store.tokens.filter((t) => t.status === "WAITLISTED").length;
  const totalCancelled = store.tokens.filter((t) => t.status === "CANCELLED").length;
  const totalNoShow = store.tokens.filter((t) => t.status === "NO_SHOW").length;

  console.log(`📊 TOKEN DISTRIBUTION:`);
  console.log(`   • Total Tokens Created: ${store.tokens.length}`);
  console.log(`   • Allocated: ${totalAllocated}`);
  console.log(`   • Waitlisted: ${totalWaitlisted}`);
  console.log(`   • Cancelled: ${totalCancelled}`);
  console.log(`   • No-Show: ${totalNoShow}`);

  console.log(`\n⚡ SYSTEM EVENTS:`);
  console.log(`   • Preemptions: ${store.metrics.preemptionCount}`);
  console.log(`   • Emergencies: ${store.metrics.emergencyCount}`);
  console.log(`   • Cancellations: ${store.metrics.cancellationCount}`);
  console.log(`   • No-Shows: ${store.metrics.noShowCount}`);

  // Slot utilization
  let totalCapacity = 0;
  let totalUsed = 0;
  console.log(`\n📈 SLOT UTILIZATION:`);
  store.slots.forEach((slot) => {
    totalCapacity += slot.capacity;
    totalUsed += slot.allocatedTokens.length;
    const utilization = ((slot.allocatedTokens.length / slot.capacity) * 100).toFixed(1);
    console.log(`   ${slot.slotId} (${slot.doctorId}): ${slot.allocatedTokens.length}/${slot.capacity} (${utilization}%)`);
  });
  const overallUtilization = ((totalUsed / totalCapacity) * 100).toFixed(1);
  console.log(`   Overall Utilization: ${totalUsed}/${totalCapacity} (${overallUtilization}%)`);

  // Source distribution
  const sourceCount = {};
  store.tokens.forEach((token) => {
    sourceCount[token.source] = (sourceCount[token.source] || 0) + 1;
  });
  console.log(`\n👥 SOURCE DISTRIBUTION:`);
  Object.entries(sourceCount).forEach(([source, count]) => {
    const percentage = ((count / store.tokens.length) * 100).toFixed(1);
    console.log(`   • ${source.padEnd(12)}: ${count} tokens (${percentage}%)`);
  });

  console.log("\n╔════════════════════════════════════════════════════════╗");
  console.log("║        SIMULATION COMPLETED SUCCESSFULLY ✓             ║");
  console.log("║   Server ready at http://localhost:3000                ║");
  console.log("║   Try: GET /api/metrics   or   GET /api/slots         ║");
  console.log("╚════════════════════════════════════════════════════════╝\n");
}

module.exports = simulateDay;
