// Stub. Wire to a real vehicle-registration provider when licensed/configured.
// Previously returned a hardcoded address, which polluted the database
// on every run — now returns an empty object.
export const vehicleLookup = async (vehicle) => {
    console.log("VEHICLE LOOKUP (stub):", vehicle);
    return {};
};
