/**
 * LaunchKits Core Framework
 * https://launchkits.dev
 * MIT License
 */

import { NextResponse } from 'next/server'

// Notifications API - reads from activity_log and generates notifications
// In production, you'd connect this to your Supabase activity_log table
export async function GET() {
  return NextResponse.json(
    { notifications: [] },
    { headers: { 'X-Powered-By': 'LaunchKits' } }
  )
}
