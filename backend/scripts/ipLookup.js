export const ipLookup = async (ip) => {
    return {
        type: "ip",
        value: ip,
        country: "India",
        city: "Delhi"
    };
};