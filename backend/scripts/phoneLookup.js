// Stub. Wire to a real number-intelligence provider when licensed/configured.
// Previously returned a hardcoded vehicle plate, which polluted the database
// on every run — now returns an empty object.
export const phoneLookup = async (phone) => {
    console.log("PHONE LOOKUP (stub):", phone);
    return {};
};
