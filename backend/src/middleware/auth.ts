import { Request, Response, NextFunction } from 'express'
import { clerkClient } from '@clerk/express'

export interface AuthRequest extends Request {
  userId?: string
}

/**
 * Verifies the Clerk session token from the Authorization header.
 *
 * HOW THIS WORKS:
 * 1. The frontend calls `window.Clerk.session.getToken()` and sends it as
 *    `Authorization: Bearer <token>`.
 * 2. This middleware extracts that token and calls `clerkClient.verifyToken()`.
 * 3. Clerk verifies the signature (using your CLERK_SECRET_KEY) and returns
 *    the decoded payload, which contains `sub` — the Clerk user ID.
 * 4. We attach it to `req.userId` so downstream handlers can use it,
 *    maintaining the same `AuthRequest` interface your routes already use.
 *
 * WHY `verifyToken()` INSTEAD OF CLERK'S EXPRESS MIDDLEWARE?
 * Clerk provides `clerkMiddleware()` for Express, but it modifies the request
 * object in ways that don't align with your existing `AuthRequest` pattern.
 * Using `verifyToken()` is a surgical replacement — same interface, new
 * verification engine. Your routes don't change at all.
 */
export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1]
  if (!token) {
    res.status(401).json({ error: 'No token provided' })
    return
  }
  try {
    const decoded = await clerkClient.verifyToken(token)
    req.userId = decoded.sub // Clerk user ID (e.g., "user_2abc123...")
    next()
  } catch (err) {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}
