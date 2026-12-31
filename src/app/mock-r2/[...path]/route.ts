import { NextResponse } from 'next/server';

export async function GET() {
  if (process.env.ENABLE_TEST_AUTH !== 'true') {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }
  // 1x1 transparent PNG
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  );
  return new NextResponse(png, {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' },
  });
}
