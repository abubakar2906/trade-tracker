import { Request, Response, NextFunction } from 'express'
import { clerkMiddleware, requireAuth, getAuth } from '@clerk/express'

export interface AuthRequest extends Request {
  userId?: string
}

/**
 * Verifies the Clerk session token from the Authorization header.
 */
export const authenticate = [
  // Parse the Clerk token
  clerkMiddleware(),
  // Clerk's built-in middleware requires the token to be valid
  requireAuth(),
  // Custom middleware to map Clerk's auth object to our existing AuthRequest interface
  (req: AuthRequest, res: Response, next: NextFunction) => {
    const auth = getAuth(req)
    if (!auth || !auth.userId) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }
    req.userId = auth.userId
    next()
  }
]
