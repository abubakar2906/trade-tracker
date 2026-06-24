// Module declarations for packages that bundle their own types
// but are sometimes not resolved correctly by the IDE TypeScript server.
declare module 'recharts'
declare module 'lucide-react'
declare module '@hookform/resolvers/zod'
// Clerk global type
interface Window {
    Clerk?: {
        session?: {
            getToken: () => Promise<string | null>
        }
    }
}

declare module '*.svg' {
    const content: string
    export default content
}
