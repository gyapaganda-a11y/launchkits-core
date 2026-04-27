/**
 * LaunchKits Core Framework
 * https://launchkits.dev
 * MIT License
 */

import { NextResponse } from 'next/server'

// Activity feed API - reads recent actions across the org
// In production, connect to sk_core_activity_log table
export async function GET() {
  return NextResponse.json(
    { activities: [] },
    { headers: { 'X-Powered-By': 'LaunchKits' } }
  )
}
