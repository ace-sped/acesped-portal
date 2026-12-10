import { NextRequest, NextResponse } from 'next/server';
import {
  CONTENT_TYPES,
  type ContentType,
  ensurePublications,
  listPublications,
} from '@/lib/publications';

export async function GET(request: NextRequest) {
  try {
    await ensurePublications();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;
    const category = searchParams.get('category') || searchParams.get('topic') || undefined;
    const sortBy = (searchParams.get('sortBy') || 'newest') as
      | 'newest'
      | 'oldest'
      | 'title_asc'
      | 'title_desc';
    const all = searchParams.get('all') === 'true';
    const rawType = searchParams.get('contentType') || searchParams.get('type');

    let contentType: ContentType | 'All' | undefined = 'All';
    if (rawType && rawType !== 'All') {
      contentType = CONTENT_TYPES.includes(rawType as ContentType)
        ? (rawType as ContentType)
        : undefined;
      if (!contentType) {
        return NextResponse.json(
          { success: false, message: 'Invalid content type' },
          { status: 400 }
        );
      }
    }

    const publications = await listPublications({
      publishedOnly: !all,
      contentType,
      category,
      search,
      sortBy,
    });

    return NextResponse.json({
      success: true,
      publications,
      total: publications.length,
    });
  } catch (error) {
    console.error('Error fetching publications:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch publications' },
      { status: 500 }
    );
  }
}
