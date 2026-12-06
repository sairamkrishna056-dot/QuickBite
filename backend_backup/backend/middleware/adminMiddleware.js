const { protect, authorize } = require("./authMiddleware");

// Every admin endpoint must verify a valid JWT and the current database role.
const adminOnly = [protect, authorize("admin")];

module.exports = adminOnly;
