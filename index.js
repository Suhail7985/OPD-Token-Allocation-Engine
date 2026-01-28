const express = require("express");
const tokenRoutes = require("./routes/tokenRoutes");
const initData = require("./data/initData");

const app = express();
app.use(express.json());

// Initialize data FIRST
initData();

// Setup routes
app.use("/api", tokenRoutes);

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`\nOPD Token Engine running on port ${PORT}`);
  console.log(`Try: curl http://localhost:3000/api/health\n`);
  
  // Run simulation in the background AFTER server is listening
  setTimeout(() => {
    const simulateDay = require("./simulation/simulateDay");
    simulateDay();
  }, 100);
});
