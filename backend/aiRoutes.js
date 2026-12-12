
const express = require("express");
const { retrieveKnowledge } = require("./rag");

const router = express.Router();

router.post("/ask", async (req, res) => {
    try {
        const { question } = req.body;

        if (typeof question !== "string" || !question.trim()) {
            return res.status(400).json({
                error: "Please enter a valid question."
            });
        }

        const results = retrieveKnowledge(question);

        if (!results || results.length === 0) {
            return res.json({
                answer: "No matching troubleshooting guide found. Please contact IT support.",
                sources: []
            });
        }

        if (!process.env.GEMINI_API_KEY) {
            return res.status(503).json({
                error: "Gemini API key is missing in .env"
            });
        }

        const { GoogleGenAI } = require("@google/genai");

        const ai = new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY.trim()
        });

        const context = results.map(item =>
            `Source: ${item.name}\n${item.content}`
        ).join("\n\n");

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `
You are an IT Helpdesk troubleshooting assistant.

Answer using the supplied troubleshooting information.
Give simple numbered steps.
Use beginner-friendly language.
Do not invent solutions.
If the information is insufficient, clearly say so.

Question: ${question}

Knowledge:
${context}
`
        });

        console.log("Gemini response generated successfully.");

        return res.json({
            answer: response.text,
            sources: [...new Set(results.map(item => item.name))]
        });

    } catch (error) {
        console.error("GEMINI ERROR:", error.message);

        return res.status(500).json({
            error: "AI service failed. Please try again.",
            details: error.message
        });
    }
});

module.exports = router;
