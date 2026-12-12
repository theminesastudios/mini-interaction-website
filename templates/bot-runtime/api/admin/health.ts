import { handleAdminHealth } from "../../lib/admin.js";
import { adaptWebHandler } from "../../lib/node-adapter.js";

export default adaptWebHandler((request) => handleAdminHealth(request));
