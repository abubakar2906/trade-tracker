import { Router, Request, Response } from 'express'
import { Webhook } from 'svix'
import prisma from '../db/client.js'
import { logger } from '../utils/logger.js'

const router = Router()

/**
 * Clerk Webhook Handler
 *
 * WHY WEBHOOKS?
 * When a user signs up via Clerk, the user record exists only in Clerk's system.
 * But your Trade, Strategy, and AIInsight models all have `userId` foreign keys
 * pointing to your User table. Without a webhook, the first API call after signup
 * would fail with a foreign key constraint violation.
 *
 * HOW IT WORKS:
 * 1. User signs up on your /sign-up page (Clerk handles it)
 * 2. Clerk sends a POST to this webhook endpoint with the user data
 * 3. We create a User row in your database with the Clerk user ID
 * 4. Now when the user hits /api/trades, `req.userId` matches a real row
 *
 * SECURITY:
 * Clerk signs every webhook payload with a secret (CLERK_WEBHOOK_SECRET).
 * We verify that signature using the `svix` library before processing.
 * This prevents anyone from spoofing user creation requests.
 */
router.post('/', async (req: Request, res: Response) => {
    const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET

    if (!WEBHOOK_SECRET) {
        logger.error('Missing CLERK_WEBHOOK_SECRET environment variable')
        res.status(500).json({ error: 'Server misconfiguration' })
        return
    }

    // Get the Svix headers for verification
    const svix_id = req.headers['svix-id'] as string
    const svix_timestamp = req.headers['svix-timestamp'] as string
    const svix_signature = req.headers['svix-signature'] as string

    if (!svix_id || !svix_timestamp || !svix_signature) {
        res.status(400).json({ error: 'Missing svix headers' })
        return
    }

    const wh = new Webhook(WEBHOOK_SECRET)
    let evt: any

    try {
        evt = wh.verify(JSON.stringify(req.body), {
            'svix-id': svix_id,
            'svix-timestamp': svix_timestamp,
            'svix-signature': svix_signature,
        })
    } catch (err) {
        logger.error(err, 'Webhook signature verification failed')
        res.status(400).json({ error: 'Invalid webhook signature' })
        return
    }

    const eventType = evt.type

    if (eventType === 'user.created') {
        const { id, email_addresses, first_name, last_name } = evt.data
        const primaryEmail = email_addresses?.[0]?.email_address

        try {
            await prisma.user.create({
                data: {
                    id: id, // Use Clerk's user ID as your primary key
                    email: primaryEmail || '',
                    fullName: [first_name, last_name].filter(Boolean).join(' ') || null,
                },
            })
            logger.info({ clerkUserId: id }, 'User created from webhook')
        } catch (err) {
            logger.error(err, 'Failed to create user from webhook')
            // Don't return 500 — Clerk will retry. If it's a duplicate, that's fine.
        }
    }

    if (eventType === 'user.updated') {
        const { id, email_addresses, first_name, last_name } = evt.data
        const primaryEmail = email_addresses?.[0]?.email_address

        try {
            await prisma.user.update({
                where: { id: id },
                data: {
                    email: primaryEmail || undefined,
                    fullName: [first_name, last_name].filter(Boolean).join(' ') || undefined,
                },
            })
            logger.info({ clerkUserId: id }, 'User updated from webhook')
        } catch (err) {
            logger.error(err, 'Failed to update user from webhook')
        }
    }

    if (eventType === 'user.deleted') {
        const { id } = evt.data

        try {
            await prisma.user.delete({ where: { id: id } })
            logger.info({ clerkUserId: id }, 'User deleted from webhook')
        } catch (err) {
            logger.error(err, 'Failed to delete user from webhook')
        }
    }

    res.status(200).json({ received: true })
})

export default router
