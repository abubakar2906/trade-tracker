import { Request, Response, NextFunction } from 'express'
import { clerkMiddleware, requireAuth, getAuth, clerkClient } from '@clerk/express'
import prisma from '../db/client.js'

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
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    const auth = getAuth(req)
    if (!auth || !auth.userId) {
      res.status(401).json({ error: 'Unauthorized' })
      return
    }
    req.userId = auth.userId

    try {
      // Fallback: Ensure user exists in our DB in case the webhook failed or hasn't fired yet
      const user = await prisma.user.findUnique({
        where: { id: req.userId }
      })
      
      if (!user) {
        const clerkUser = await clerkClient.users.getUser(req.userId)
        
        let primaryEmail = clerkUser.emailAddresses.find(
          (email: any) => email.id === clerkUser.primaryEmailAddressId
        )?.emailAddress || clerkUser.emailAddresses[0]?.emailAddress
        
        if (!primaryEmail) {
          // Fallback to a unique dummy email if the user signed up via phone or otherwise has no email
          primaryEmail = `no-email-${req.userId}@placeholder.com`
        }
        
        await prisma.user.create({
          data: {
            id: req.userId,
            email: primaryEmail,
            fullName: [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ') || null,
          }
        })
        console.log(`Fallback: Created user ${req.userId} in DB via middleware.`)
      }
    } catch (err: any) {
      console.error('Error ensuring user exists in DB via middleware:', err)
      // If we fail to create the user, do not proceed because the trade creation will fail with a foreign key constraint.
      res.status(500).json({ 
        error: 'Failed to sync user to database. Please ensure CLERK_SECRET_KEY is valid and try again.',
        details: err?.message || String(err)
      })
      return
    }

    next()
  }
]

