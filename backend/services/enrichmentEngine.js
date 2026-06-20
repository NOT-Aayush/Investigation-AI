import { phoneLookup } from "../scripts/phoneLookup.js";
import { vehicleLookup } from "../scripts/vehicleLookup.js";
import { ipLookup } from "../scripts/ipLookup.js";
import { usernameLookup } from "../scripts/usernameLookup.js";

const safe = async (label, fn, arg) => {
    try {
        return await fn(arg);
    } catch (error) {
        console.warn(`${label} failed for "${arg}":`, error.message);
        return null;
    }
};

export const enrichKnowledge = async (knowledge) => {
    const tasks = [
        ...(knowledge.phones || []).map((p) => safe("phoneLookup", phoneLookup, p)),
        ...(knowledge.vehicles || []).map((v) => safe("vehicleLookup", vehicleLookup, v)),
        ...(knowledge.ips || []).map((i) => safe("ipLookup", ipLookup, i)),
        ...(knowledge.usernames || []).map((u) => safe("usernameLookup", usernameLookup, u)),
    ];

    const results = await Promise.all(tasks);
    return results.filter((r) => r && typeof r === "object");
};
