import { adaptWebHandler } from "../lib/node-adapter.js";
import { handleInteractions } from "../lib/runtime.js";

export default adaptWebHandler((request) => handleInteractions(request));
