import { getAuth } from "@/lib/auth";

// Thin wrappers instead of toNextJsHandler so auth initializes lazily
// (toNextJsHandler would force it at module load, i.e. at build time).

export async function GET(request: Request) {
  return getAuth().handler(request);
}

export async function POST(request: Request) {
  return getAuth().handler(request);
}
