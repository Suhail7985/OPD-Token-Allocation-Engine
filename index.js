const express = require("express");
const tokenRoutes = require("./routes/tokenRoutes");
const initData = require("./data/initData");

const app = express();
app.use(express.json());

// Initialize data FIRST
initData();

// Then run simulation
const simulateDay = require("./simulation/simulateDay");
simulateDay();

// Setup routes
app.use("/api", tokenRoutes);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`OPD Token Engine running on port ${PORT}`);
});
