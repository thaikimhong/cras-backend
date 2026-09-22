export function success<T>(message: string, data?: T) {
  return {
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
  };
}

export function failure(message: string) {
  return {
    success: false,
    message,
  };
}
