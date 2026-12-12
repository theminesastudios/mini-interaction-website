import { handleCommandById } from "../../../lib/admin.js";
import { adaptWebHandler } from "../../../lib/node-adapter.js";

export default adaptWebHandler((request) => {
  const id = new URL(request.url).pathname.split("/").at(-1) ?? "";
  return handleCommandById(request, decodeURIComponent(id));
});
