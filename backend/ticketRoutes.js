
const express = require("express");
const { randomUUID } = require("crypto");
const db = require("./database");

const router = express.Router();

// Automatic ticket priority detection
function detectPriority(title, description) {
    const text = `${title} ${description}`.toLowerCase();

    const criticalKeywords = [
        "server down",
        "system down",
        "complete outage",
        "all users affected",
        "security breach",
        "data breach",
        "ransomware"
    ];

    const highKeywords = [
        "cannot access",
        "network down",
        "internet down",
        "multiple users",
        "urgent",
        "application down",
        "email server down"
    ];

    const lowKeywords = [
        "minor issue",
        "general query",
        "software suggestion",
        "feature request"
    ];

    if (criticalKeywords.some(word => text.includes(word))) {
        return "Critical";
    }

    if (highKeywords.some(word => text.includes(word))) {
        return "High";
    }

    if (lowKeywords.some(word => text.includes(word))) {
        return "Low";
    }

    return "Medium";
}

// Get all tickets
router.get("/", (req, res) => {
    const tickets = db.prepare(
        "SELECT * FROM tickets ORDER BY created_at DESC"
    ).all();

    res.json(tickets);
});

// Create ticket with automatic priority
router.post("/", (req, res) => {
    const { title, description, category } = req.body;

    if (!title?.trim() || !description?.trim() || !category) {
        return res.status(400).json({
            error: "Invalid ticket details"
        });
    }

    const priority = detectPriority(title, description);

    const id = "TKT-" + randomUUID()
        .slice(0, 8).toUpperCase();

    db.prepare(`
        INSERT INTO tickets
        (id, title, description, category, priority)
        VALUES (?, ?, ?, ?, ?)
    `).run(
        id,
        title.trim(),
        description.trim(),
        category,
        priority
    );

    db.prepare(`
        INSERT INTO ticket_history
        (ticket_id, action, details)
        VALUES (?, 'Created', ?)
    `).run(id, `Ticket created with ${priority} priority`);

    res.status(201).json({
        message: "Ticket created successfully",
        id,
        priority
    });
});

// Assign technician
router.put("/:id/assign", (req, res) => {
    const { technician } = req.body;

    if (!technician?.trim()) {
        return res.status(400).json({
            error: "Technician required"
        });
    }

    const ticket = db.prepare(
        "SELECT id FROM tickets WHERE id = ?"
    ).get(req.params.id);

    if (!ticket) {
        return res.status(404).json({
            error: "Ticket not found"
        });
    }

    db.prepare(
        "UPDATE tickets SET assigned_to = ? WHERE id = ?"
    ).run(technician.trim(), req.params.id);

    db.prepare(`
        INSERT INTO ticket_history
        (ticket_id, action, details)
        VALUES (?, 'Assigned', ?)
    `).run(req.params.id, technician.trim());

    res.json({ message: "Technician assigned" });
});

// Update ticket status
router.put("/:id/status", (req, res) => {
    const { status } = req.body;

    if (!["Open", "In Progress", "Resolved"].includes(status)) {
        return res.status(400).json({
            error: "Invalid status"
        });
    }

    const ticket = db.prepare(
        "SELECT id FROM tickets WHERE id = ?"
    ).get(req.params.id);

    if (!ticket) {
        return res.status(404).json({
            error: "Ticket not found"
        });
    }

    db.prepare(
        "UPDATE tickets SET status = ? WHERE id = ?"
    ).run(status, req.params.id);

    db.prepare(`
        INSERT INTO ticket_history
        (ticket_id, action, details)
        VALUES (?, 'Status Updated', ?)
    `).run(req.params.id, status);

    res.json({ message: "Status updated" });
});

// Get ticket history
router.get("/:id/history", (req, res) => {
    const history = db.prepare(
        "SELECT * FROM ticket_history WHERE ticket_id = ? ORDER BY created_at DESC"
    ).all(req.params.id);

    res.json(history);
});

module.exports = router;
