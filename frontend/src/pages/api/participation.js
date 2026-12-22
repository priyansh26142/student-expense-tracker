import { backend } from "../../server/backend.js";
import { participate } from "../../server/participation.js";

export const prerender = false;
export function POST({ request }) {
  return participate(request, backend(request));
}
