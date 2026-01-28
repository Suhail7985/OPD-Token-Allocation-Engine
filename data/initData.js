const store = require("./store");

function initData() {
  // Doctors
  store.doctors = [
    { doctorId: "D1", name: "Dr. A" },
    { doctorId: "D2", name: "Dr. B" },
    { doctorId: "D3", name: "Dr. C" }
  ];

  // Slots
  store.slots = [
    { slotId: "S1", doctorId: "D1", time: "09-10", capacity: 2, allocatedTokens: [] },
    { slotId: "S2", doctorId: "D1", time: "10-11", capacity: 2, allocatedTokens: [] },

    { slotId: "S3", doctorId: "D2", time: "09-10", capacity: 2, allocatedTokens: [] },
    { slotId: "S4", doctorId: "D2", time: "10-11", capacity: 2, allocatedTokens: [] },

    { slotId: "S5", doctorId: "D3", time: "10-11", capacity: 2, allocatedTokens: [] }
  ];

  console.log("Doctors and slots initialized");
}

module.exports = initData;
