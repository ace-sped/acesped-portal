import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { apiErrorPayload, isTechnicalErrorMessage } from '@/lib/friendly-error';

// GET all news (public endpoint)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const isPublished = searchParams.get('isPublished');
    const isFeatured = searchParams.get('isFeatured');

    const where: any = {};
    
    // Check total news count first (with error handling)
    let allNewsCount = 0;
    let publishedCount = 0;
    try {
      allNewsCount = await prisma.news.count();
      publishedCount = await prisma.news.count({ where: { isPublished: true } });
      console.log(`Total news in database: ${allNewsCount}, Published: ${publishedCount}`);
    } catch (countError: unknown) {
      console.error('Error counting news:', countError);
      const countMessage =
        countError instanceof Error ? countError.message : String(countError ?? '');
      if (isTechnicalErrorMessage(countMessage)) {
        return NextResponse.json(
          apiErrorPayload(
            countError,
            "We couldn't connect to the server right now. Please try again shortly."
          ),
          { status: 503 }
        );
      }
      // Continue with query for non-connection count failures
    }
    
    // Only show published news for public endpoint
    // If there are news but none published, show all for testing/debugging
    if (publishedCount === 0 && allNewsCount > 0) {
      console.log('No published news found, showing all news for testing');
      // Don't filter by isPublished - show all news
    } else {
      where.isPublished = true;
    }
    
    if (category && category !== 'All') {
      where.category = category.toUpperCase();
    }

    // Only filter by isFeatured if explicitly requested
    // This allows fetching all published news and filtering on frontend
    if (isFeatured === 'true') {
      where.isFeatured = true;
    } else if (isFeatured === 'false') {
      where.isFeatured = false;
    }
    // If isFeatured is not specified, return both featured and non-featured

    // Build orderBy - use createdAt as primary sort since publishedAt can be null
    const news = await prisma.news.findMany({
      where: Object.keys(where).length > 0 ? where : {},
      orderBy: [
        { createdAt: 'desc' },
      ],
    });

    console.log(`Found ${news.length} news items matching criteria`);

    return NextResponse.json({
      success: true,
      news: news || [],
    });
  } catch (error: unknown) {
    console.error('Error fetching news:', error);
    return NextResponse.json(
      apiErrorPayload(
        error,
        "We couldn't load news right now. Please try again shortly."
      ),
      { status: 503 }
    );
  }
}

