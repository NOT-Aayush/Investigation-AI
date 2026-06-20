import { processEvidence } from "./evidenceProcessor.js";
import { extractKnowledge } from "./llmExtractor.js";
import { enrichKnowledge } from "./enrichmentEngine.js";
import { saveInvestigation } from "../repositories/investigationRepository.js";
import { saveEntities, searchEntities } from "../repositories/entityRepository.js";
import { buildReport } from "./reportBuilder.js";
import { askLlama } from "./llm.js";
import { buildDatabaseReport } from "./databaseReportBuilder.js";

// Flatten { type: [values...] } into [{ type, value }, ...] for bulk insert.
const flattenEntities = (knowledge) => {
    const out = [];
    for (const [type, values] of Object.entries(knowledge || {})) {
        if (!Array.isArray(values)) continue;
        for (const value of values) {
            if (value != null && value !== "") {
                out.push({ type, value: String(value) });
            }
        }
    }
    return out;
};

export const fileInvestigation = async (files, prompt) => {
    const hasFiles = Array.isArray(files) && files.length > 0;

    let knowledge = {};
    let enrichment = [];

    if (hasFiles) {
        const evidence = await processEvidence(files);
        const knowledge = await extractKnowledge(prompt, evidence);
        console.log("KNOWLEDGE:", knowledge);

        const investigationId = await saveInvestigation(prompt);

        const directEntities = flattenEntities(knowledge);
        await saveEntities(directEntities, investigationId);

        const enrichment = await enrichKnowledge(knowledge);
        console.log("ENRICHMENT:", enrichment);

        const enrichedEntities = enrichment.flatMap(flattenEntities);
        await saveEntities(enrichedEntities, investigationId);

        console.log("DATABASE UPDATED");
    }

    const results = await searchEntities(prompt);

    let report;

    if (hasFiles) {
        report = buildReport( knowledge, enrichment, prompt );
    } else {
        report = buildDatabaseReport( results, prompt );
    }

    const analysisPrompt = `
    You are a professional investigator.

    The report below has already been shown to the user.

    Do not repeat the entities.

    Provide:

    - Key findings
    - Relationships
    - Suspicious indicators
    - Recommended next steps

    REPORT:

    ${report}
    `;

    const analysis = await askLlama(analysisPrompt);

    return `
    ${report}

    ---

    # AI Analysis

    ${analysis}

    ---

    # Database Matches

    \`\`\`json
    ${JSON.stringify(results, null, 2)}
    \`\`\`
    `;
};
