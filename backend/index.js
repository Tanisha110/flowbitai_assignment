const express = require("express");
const app = express();
const PORT = 5050;

app.use(express.json());

// Default route
app.get("/", (req, res) => {
  res.send("Hello from Node.js backend 🚀");
});

// Example API
app.get("/api/data", (req, res) => {
  res.json({ message: "This is backend data ✅" });
});

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
