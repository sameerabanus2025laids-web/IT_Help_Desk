
// ======================================
// IT HELPDESK ASSISTANT - MAIN JAVASCRIPT
// ======================================

const API_BASE = "/api";

// ======================================
// PAGE NAVIGATION
// ======================================

function showPage(pageId, clickedButton) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageId);

    if (!selectedPage) return;

    selectedPage.classList.add("active");

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });

    if (clickedButton) {
        clickedButton.classList.add("active");
    } else {
        const matchingButton = [...document.querySelectorAll(".nav-btn")]
            .find(button =>
                button.getAttribute("onclick")?.includes(`'${pageId}'`)
            );

        if (matchingButton) matchingButton.classList.add("active");
    }

    const headings = {
        dashboard: "Dashboard",
        create: "Create Ticket",
        tickets: "Manage Tickets",
        assistant: "AI Assistant"
    };

    document.getElementById("pageHeading").textContent =
        headings[pageId] || "IT Helpdesk";

    if (pageId === "tickets") {
        loadTickets();
    }

    if (pageId === "dashboard") {
        loadDashboard();
    }
}

// ======================================
// API RESPONSE HANDLING
// ======================================

async function readResponse(response) {
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}

// ======================================
// CREATE TICKET
// ======================================

document.getElementById("ticketForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = document.getElementById("title").value.trim();
    const category = document.getElementById("category").value;
    const description = document.getElementById("description").value.trim();

    const message = document.getElementById("message");

    if (!title || !category || !description) {
        message.textContent = "Please fill in all fields.";
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/tickets`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                title,
                category,
                description
            })
        });

        const data = await readResponse(response);

        message.textContent =
            `Ticket created successfully! ID: ${data.id} | Priority: ${data.priority}`;

        message.style.color = "green";

        this.reset();

        await loadTickets();
        await loadDashboard();

        setTimeout(() => {
            showPage("tickets");
        }, 1200);

    } catch (error) {
        console.error("Ticket creation error:", error);
        message.textContent = error.message;
        message.style.color = "red";
    }
});

// ======================================
// LOAD ALL TICKETS
// ======================================

async function loadTickets() {
    const table = document.getElementById("ticketTable");

    table.replaceChildren();

    try {
        const response = await fetch(`${API_BASE}/tickets`);
        const tickets = await readResponse(response);

        if (!Array.isArray(tickets)) {
            throw new Error("Invalid ticket data received.");
        }

        if (tickets.length === 0) {
            const row = document.createElement("tr");
            const cell = document.createElement("td");

            cell.colSpan = 7;
            cell.textContent = "No tickets created yet.";

            row.appendChild(cell);
            table.appendChild(row);

            await loadDashboard();
            return;
        }

        tickets.forEach(ticket => {
            const row = document.createElement("tr");

            // Ticket ID
            const idCell = document.createElement("td");
            idCell.textContent = ticket.id || "-";
            row.appendChild(idCell);

            // Issue
            const titleCell = document.createElement("td");
            titleCell.textContent = ticket.title || "-";
            row.appendChild(titleCell);

            // Category
            const categoryCell = document.createElement("td");
            categoryCell.textContent = ticket.category || "-";
            row.appendChild(categoryCell);

            // Priority
            const priorityCell = document.createElement("td");
            priorityCell.textContent = ticket.priority || "Medium";
            row.appendChild(priorityCell);

            // Technician assignment
            const assignedCell = document.createElement("td");

            const assignButton = document.createElement("button");
            assignButton.textContent = ticket.assigned_to || "Assign";
            assignButton.addEventListener("click", () => {
                assignTechnician(ticket.id);
            });

            assignedCell.appendChild(assignButton);
            row.appendChild(assignedCell);

            // Status
            const statusCell = document.createElement("td");

            const statusSelect = document.createElement("select");

            ["Open", "In Progress", "Resolved"].forEach(status => {
                const option = document.createElement("option");
                option.value = status;
                option.textContent = status;

                if ((ticket.status || "Open") === status) {
                    option.selected = true;
                }

                statusSelect.appendChild(option);
            });

            statusSelect.addEventListener("change", () => {
                updateStatus(ticket.id, statusSelect.value);
            });

            statusCell.appendChild(statusSelect);
            row.appendChild(statusCell);

            // Actions
            const actionCell = document.createElement("td");

            const historyButton = document.createElement("button");
            historyButton.textContent = "History";
            historyButton.addEventListener("click", () => {
                viewHistory(ticket.id);
            });

            actionCell.appendChild(historyButton);
            row.appendChild(actionCell);

            table.appendChild(row);
        });

        await loadDashboard();

    } catch (error) {
        console.error("Loading tickets error:", error);

        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 7;
        cell.textContent = "Unable to load tickets: " + error.message;

        row.appendChild(cell);
        table.appendChild(row);
    }
}

// ======================================
// ASSIGN TECHNICIAN
// ======================================

async function assignTechnician(ticketId) {
    const technician = prompt("Enter technician name:");

    if (!technician || !technician.trim()) return;

    try {
        const response = await fetch(
            `${API_BASE}/tickets/${encodeURIComponent(ticketId)}/assign`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    technician: technician.trim()
                })
            }
        );

        await readResponse(response);

        alert("Technician assigned successfully!");

        await loadTickets();

    } catch (error) {
        console.error("Assignment error:", error);
        alert(error.message);
    }
}

// ======================================
// UPDATE TICKET STATUS
// ======================================

async function updateStatus(ticketId, status) {
    try {
        const response = await fetch(
            `${API_BASE}/tickets/${encodeURIComponent(ticketId)}/status`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ status })
            }
        );

        await readResponse(response);

        await loadTickets();
        await loadDashboard();

    } catch (error) {
        console.error("Status update error:", error);
        alert(error.message);
    }
}

// ======================================
// TICKET HISTORY
// ======================================

async function viewHistory(ticketId) {
    try {
        const response = await fetch(
            `${API_BASE}/tickets/${encodeURIComponent(ticketId)}/history`
        );

        const history = await readResponse(response);

        if (!history.length) {
            alert("No history available for this ticket.");
            return;
        }

        const details = history.map(item =>
            `${item.created_at || ""} - ${item.action}: ${item.details}`
        ).join("\n");

        alert(`Ticket History: ${ticketId}\n\n${details}`);

    } catch (error) {
        console.error("History error:", error);
        alert(error.message);
    }
}

// ======================================
// DASHBOARD STATISTICS
// ======================================

async function loadDashboard() {
    try {
        const response = await fetch(`${API_BASE}/tickets`);
        const tickets = await readResponse(response);

        document.getElementById("total").textContent = tickets.length;

        document.getElementById("open").textContent =
            tickets.filter(ticket =>
                (ticket.status || "Open") === "Open"
            ).length;

        document.getElementById("progress").textContent =
            tickets.filter(ticket =>
                ticket.status === "In Progress"
            ).length;

        document.getElementById("resolved").textContent =
            tickets.filter(ticket =>
                ticket.status === "Resolved"
            ).length;

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}

// ======================================
// AI ASSISTANT
// ======================================

document.getElementById("chatForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const input = document.getElementById("question");
    const chatMessages = document.getElementById("chatMessages");

    const question = input.value.trim();

    if (!question) return;

    addChatMessage(question, "user");

    input.value = "";

    const loadingMessage = addChatMessage(
        "Thinking... Please wait.",
        "bot"
    );

    try {
        const response = await fetch(`${API_BASE}/ai/ask`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ question })
        });

        const data = await readResponse(response);

        loadingMessage.textContent =
            data.answer || "No answer received.";

        if (data.sources && data.sources.length > 0) {
            const sourceText = document.createElement("small");
            sourceText.textContent =
                "Sources: " + data.sources.join(", ");

            loadingMessage.appendChild(sourceText);
        }

    } catch (error) {
        console.error("AI error:", error);

        loadingMessage.textContent =
            "Unable to contact the AI assistant. " + error.message;
    }

    chatMessages.scrollTop = chatMessages.scrollHeight;
});

// ======================================
// CHAT MESSAGE DISPLAY
// ======================================

function addChatMessage(message, type) {
    const chatMessages = document.getElementById("chatMessages");

    const paragraph = document.createElement("p");

    paragraph.className = type;
    paragraph.textContent = message;

    chatMessages.appendChild(paragraph);

    chatMessages.scrollTop = chatMessages.scrollHeight;

    return paragraph;
}

// ======================================
// INITIAL PAGE LOAD
// ======================================

document.addEventListener("DOMContentLoaded", async () => {
    await loadTickets();
    await loadDashboard();
});
