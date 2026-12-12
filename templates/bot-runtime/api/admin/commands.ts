import { handleCommandsIndex } from "../../lib/admin.js";
import { adaptWebHandler } from "../../lib/node-adapter.js";

export default adaptWebHandler((request) => handleCommandsIndex(request));
