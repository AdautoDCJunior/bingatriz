export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export function isDuplicateKey(error: unknown): error is { keyPattern: Record<string, number> } {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}
