
const fs = require("fs");
const path = require("path");

const folder = path.join(__dirname, "../knowledge_base");

function retrieveKnowledge(question) {
    if (!fs.existsSync(folder)) {
        console.log("Knowledge base folder not found!");
        return [];
    }

    const files = fs.readdirSync(folder)
        .filter(file => file.endsWith(".txt"));

    const questionWords = question.toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter(word => word.length > 2);

    const results = [];

    for (const file of files) {
        const filePath = path.join(folder, file);

        const content = fs.readFileSync(filePath, "utf8");

        const lowerContent = content.toLowerCase();

        let score = 0;

        for (const word of questionWords) {
            if (lowerContent.includes(word)) {
                score++;
            }
        }

        // Include the complete relevant guide
        if (score > 0) {
            results.push({
                name: file,
                content: content,
                score: score
            });
        }
    }

    console.log("RAG matched files:",
        results.map(item => item.name)
    );

    return results
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);
}

module.exports = { retrieveKnowledge };
