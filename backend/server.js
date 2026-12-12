
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const ticketRoutes = require("./ticketRoutes");
const aiRoutes = require("./aiRoutes");

const app = express();

app.use(cors());
app.use(express.json({ limit: "20kb" }));

app.use(express.static(path.join(__dirname, "../frontend")));

app.get("/api/health", (req, res) => {
    res.json({
        message: "IT Helpdesk Assistant is running successfully"
    });
});

app.use("/api/tickets", ticketRoutes);
app.use("/api/ai", aiRoutes);

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "../frontend/index.html"));
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`IT Helpdesk running at http://localhost:${PORT}`);
});
