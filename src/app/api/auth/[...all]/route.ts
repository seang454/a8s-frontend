import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";

const authHandler = async (request: Request) => {
  return getAuth().handler(request);
};

export const { GET, POST } = toNextJsHandler(authHandler);
