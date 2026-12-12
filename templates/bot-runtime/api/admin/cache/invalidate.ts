import { handleCacheInvalidate } from "../../../lib/admin.js";
import { adaptWebHandler } from "../../../lib/node-adapter.js";

export default adaptWebHandler((request) => handleCacheInvalidate(request));
