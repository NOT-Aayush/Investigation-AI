export const buildReport = (knowledge, enrichment, prompt) => {
    return `
# Investigation Report

## Query

${prompt}

## Summary

- People: ${knowledge.people?.length || 0}
- Phones: ${knowledge.phones?.length || 0}
- Usernames: ${knowledge.usernames?.length || 0}
- IPs: ${knowledge.ips?.length || 0}
- Vehicles: ${knowledge.vehicles?.length || 0}
- Addresses: ${knowledge.addresses?.length || 0}

## People

${(knowledge.people || []).map(x => `- ${x}`).join("\n")}

## Phones

${(knowledge.phones || []).map(x => `- ${x}`).join("\n")}

## Usernames

${(knowledge.usernames || []).map(x => `- ${x}`).join("\n")}

## IPs

${(knowledge.ips || []).map(x => `- ${x}`).join("\n")}

## Vehicles

${(knowledge.vehicles || []).map(x => `- ${x}`).join("\n")}

## Addresses

${(knowledge.addresses || []).map(x => `- ${x}`).join("\n")}
`;
};