import { NextRequest, NextResponse } from 'next/server';
import {
  ensurePublications,
  getPublicationBySlug,
  getRelatedPublications,
} from '@/lib/publications';
import { prisma } from '@/lib/prisma';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> | { slug: string } }
) {
  try {
    const resolved = await Promise.resolve(context.params);
    const slug = resolved.slug;

    await ensurePublications();
    const publication = await getPublicationBySlug(slug);

    if (!publication) {
      return NextResponse.json(
        { success: false, message: 'Publication not found' },
        { status: 404 }
      );
    }

    // Best-effort view increment; ignore failures.
    try {
      await prisma.publication.update({
        where: { slug },
        data: { views: { increment: 1 } },
      });
    } catch {
      // no-op
    }

    const related = await getRelatedPublications(slug, 3);

    return NextResponse.json({
      success: true,
      publication,
      related,
    });
  } catch (error) {
    console.error('Error fetching publication:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch publication' },
      { status: 500 }
    );
  }
}
