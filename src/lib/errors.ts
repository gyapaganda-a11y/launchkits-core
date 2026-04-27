import { NextResponse } from 'next/server'

// ── Error Codes ──
export enum ErrorCode {
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  LIMIT_EXCEEDED = 'LIMIT_EXCEEDED',
  INVALID_INPUT = 'INVALID_INPUT',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  PAYMENT_REQUIRED = 'PAYMENT_REQUIRED',
  INTERNAL = 'INTERNAL',
}

const STATUS_MAP: Record<ErrorCode, number> = {
  [ErrorCode.UNAUTHORIZED]: 401,
  [ErrorCode.FORBIDDEN]: 403,
  [ErrorCode.LIMIT_EXCEEDED]: 429,
  [ErrorCode.INVALID_INPUT]: 400,
  [ErrorCode.NOT_FOUND]: 404,
  [ErrorCode.CONFLICT]: 409,
  [ErrorCode.PAYMENT_REQUIRED]: 402,
  [ErrorCode.INTERNAL]: 500,
}

export class AppError extends Error {
  code: ErrorCode
  details?: unknown

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message)
    this.code = code
    this.details = details
  }
}

// ── Consistent API error response ──
export function errorResponse(code: ErrorCode, message: string, details?: unknown) {
  return NextResponse.json(
    { error: { code, message, details } },
    { status: STATUS_MAP[code] || 500 }
  )
}

// ── API route wrapper with error handling ──
type RouteHandler = (req: Request) => Promise<NextResponse>

export function withErrorHandling(handler: RouteHandler): RouteHandler {
  return async (req: Request) => {
    try {
      return await handler(req)
    } catch (error: unknown) {
      if (error instanceof AppError) {
        return errorResponse(error.code, error.message, error.details)
      }

      const message = error instanceof Error ? error.message : 'An unexpected error occurred'
      console.error('[API Error]', req.url, message)

      // Never expose raw error messages to client in production
      return errorResponse(
        ErrorCode.INTERNAL,
        process.env.NODE_ENV === 'development' ? message : 'Internal server error'
      )
    }
  }
}
