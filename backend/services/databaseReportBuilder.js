export const buildDatabaseReport = (results, prompt) => {
    const grouped = {};

    for (const entity of results) {
        if (!grouped[entity.type]) {
            grouped[entity.type] = [];
        }

        grouped[entity.type].push(entity.value);
    }

    return `
# Database Search Report

## Query

${prompt}

## Summary

- Matches Found: ${results.length}

## People

${(grouped.people || []).map(x => `- ${x}`).join("\n") || "None"}

## Phones

${(grouped.phones || []).map(x => `- ${x}`).join("\n") || "None"}

## Usernames

${(grouped.usernames || []).map(x => `- ${x}`).join("\n") || "None"}

## IPs

${(grouped.ips || []).map(x => `- ${x}`).join("\n") || "None"}

## Vehicles

${(grouped.vehicles || []).map(x => `- ${x}`).join("\n") || "None"}

## Addresses

${(grouped.addresses || []).map(x => `- ${x}`).join("\n") || "None"}
`;
};