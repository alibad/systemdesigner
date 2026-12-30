export function GET(request: Request) {
  const url = new URL(request.url);
  if (process.env.NODE_ENV !== 'development' ||
      !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(request.headers.get('host') ?? '')) {
    return new Response(null, {status: 404});
  }
  url.searchParams.set('walkthrough', 'system');
  return new Response(null, { status: 307, headers: {
    Location: '/learn' + url.search,
    'Cache-Control': 'no-store',
  }});
}
