import { NextRequest, NextResponse } from 'next/server';
import { REGIONAL_FEEDS } from '@/lib/acquisition/regional-feeds';

export async function GET(req: NextRequest, { params }: { params: Promise<{ region: string }> }) {
  const { region } = await params;
  const feed = REGIONAL_FEEDS[region];

  if (!feed) {
    if (region === 'all-pakistan') {
      const allItems = Object.values(REGIONAL_FEEDS).flat();
      return NextResponse.json({
        success: true,
        region: 'all-pakistan',
        totalItems: allItems.length,
        timestamp: new Date().toISOString(),
        items: allItems,
      });
    }

    return NextResponse.json(
      {
        success: false,
        error: `Regional feed '${region}' not found. Supported feeds: ${Object.keys(REGIONAL_FEEDS).join(', ')}, all-pakistan`,
      },
      { status: 404 }
    );
  }

  return NextResponse.json({
    success: true,
    region,
    totalItems: feed.length,
    timestamp: new Date().toISOString(),
    items: feed,
  });
}
