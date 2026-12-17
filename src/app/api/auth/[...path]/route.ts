import { auth } from "@/lib/auth/server"

// Proxies /api/auth/* to Neon Auth and keeps the session cookies on this domain.
export const { GET, POST, PUT, DELETE, PATCH } = auth.handler()
