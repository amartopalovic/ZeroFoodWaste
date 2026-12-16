export type FieldError = {
  field: string
  message: string
}

// Every failed request ends as this error. Its message can be shown to the user.
export class ApiError extends Error {
  // The HTTP status code, or undefined when the server could not be reached.
  readonly status: number | undefined
  // The fields the server refused, when it named them.
  readonly fieldErrors: FieldError[]

  constructor(
    message: string,
    status?: number,
    fieldErrors: FieldError[] = [],
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  // Sent as JSON
  body?: unknown
}

// Sends a request to the server, for example api<Answer>('/auth/me'), and returns the
// JSON answer. The browser adds the login cookie by itself.
export async function api<Answer>(
  path: string,
  { method = 'GET', body }: RequestOptions = {},
): Promise<Answer> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers:
        body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError(
      'The server cannot be reached. Check your connection and try again.',
    )
  }

  // An answer without content (204), or one that did not come from our server, has no JSON.
  const answer = await response.json().catch(() => undefined)
  if (!response.ok) {
    throw new ApiError(
      answer?.message ?? 'Something went wrong. Try again in a moment.',
      response.status,
      answer?.errors,
    )
  }
  return answer
}
