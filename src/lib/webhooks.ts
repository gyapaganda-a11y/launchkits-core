import { createServerClient } from './supabase'

/**
 * Check if a webhook event has already been processed (idempotency).
 */
export async function isEventProcessed(eventId: string): Promise<boolean> {
  const supabase = createServerClient()
  const { data } = await supabase
    .from('sk_processed_events')
    .select('event_id')
    .eq('event_id', eventId)
    .single()
  return !!data
}

/**
 * Mark an event as processed.
 */
export async function markEventProcessed(eventId: string, eventType: string): Promise<void> {
  const supabase = createServerClient()
  await supabase.from('sk_processed_events').insert({ event_id: eventId, event_type: eventType })
}

/**
 * Log a webhook failure.
 */
export async function logWebhookFailure(
  eventId: string,
  eventType: string,
  errorMessage: string,
  rawPayload?: unknown
): Promise<void> {
  const supabase = createServerClient()
  await supabase.from('sk_webhook_failures').insert({
    event_id: eventId,
    event_type: eventType,
    error_message: errorMessage,
    raw_payload: rawPayload || {},
  })
}
