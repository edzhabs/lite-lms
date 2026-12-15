export function isSameOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get('host') ?? url.host;
  return request.headers.get('origin') === `${url.protocol}//${host}`;
}

export async function readJson(request: Request): Promise<unknown> {
  const contentType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (contentType !== 'application/json') return null;
  return request.json().catch(() => null);
}

export function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export function failure(status: number, code: string, message: string) {
  return json({ error: { code, message } }, status);
}
