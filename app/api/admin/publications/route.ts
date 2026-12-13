import { NextRequest, NextResponse } from 'next/server';
import type { PublicationContentType } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  CONTENT_TYPES,
  contentTypeToEnum,
  ensurePublications,
  mapDbPublication,
  type ContentType,
} from '@/lib/publications';

function slugify(title: string) {
  return title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function parseAuthors(raw: unknown) {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === 'string') {
          const name = item.trim();
          return name ? { name } : null;
        }
        if (item && typeof item === 'object' && 'name' in item) {
          const name = String((item as { name?: string }).name || '').trim();
          const role = String((item as { role?: string }).role || '').trim();
          return name ? { name, ...(role ? { role } : {}) } : null;
        }
        return null;
      })
      .filter((item): item is { name: string; role?: string } => Boolean(item));
  }
  if (typeof raw === 'string') {
    return raw
      .split(',')
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => ({ name }));
  }
  return [];
}

export async function GET() {
  try {
    await ensurePublications();
    const records = await prisma.publication.findMany({
      orderBy: [{ year: 'desc' }, { displayOrder: 'asc' }, { createdAt: 'desc' }],
    });
    return NextResponse.json({
      success: true,
      publications: records.map(mapDbPublication),
    });
  } catch (error) {
    console.error('Error listing publications:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load publications' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const title = String(body.title || '').trim();
    const abstract = String(body.abstract || '').trim();
    const year = Number(body.year) || new Date().getFullYear();
    const type = body.type as ContentType;
    const authors = parseAuthors(body.authors);
    const categories = Array.isArray(body.categories)
      ? body.categories.map((item: unknown) => String(item).trim()).filter(Boolean)
      : [];

    if (!title || !abstract || !authors.length) {
      return NextResponse.json(
        { success: false, message: 'Title, abstract, and at least one author are required' },
        { status: 400 }
      );
    }
    if (!CONTENT_TYPES.includes(type)) {
      return NextResponse.json({ success: false, message: 'Invalid content type' }, { status: 400 });
    }

    let slug = String(body.slug || '').trim() || slugify(title);
    const existing = await prisma.publication.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now().toString(36)}`;

    const created = await prisma.publication.create({
      data: {
        title,
        slug,
        abstract,
        authors,
        year,
        contentType: contentTypeToEnum(type),
        center: String(body.center || 'ACE-SPED').trim() || 'ACE-SPED',
        categories,
        journal: body.journal ? String(body.journal).trim() : null,
        doi: body.doi ? String(body.doi).trim() : null,
        sourceUrl: body.sourceUrl ? String(body.sourceUrl).trim() : null,
        isPublished: body.isPublished !== false,
        isFeatured: Boolean(body.isFeatured),
        displayOrder: Number(body.displayOrder) || 0,
        publishedAt: body.isPublished === false ? null : new Date(),
      },
    });

    return NextResponse.json({ success: true, publication: mapDbPublication(created) });
  } catch (error) {
    console.error('Error creating publication:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create publication' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const id = String(body.id || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, message: 'Publication id is required' }, { status: 400 });
    }

    const existing = await prisma.publication.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Publication not found' }, { status: 404 });
    }

    const data: {
      title?: string;
      slug?: string;
      abstract?: string;
      authors?: { name: string; role?: string }[];
      year?: number;
      contentType?: PublicationContentType;
      center?: string;
      categories?: string[];
      journal?: string | null;
      doi?: string | null;
      sourceUrl?: string | null;
      isPublished?: boolean;
      isFeatured?: boolean;
      displayOrder?: number;
      publishedAt?: Date | null;
    } = {};

    if (body.title != null) data.title = String(body.title).trim();
    if (body.slug != null) data.slug = String(body.slug).trim();
    if (body.abstract != null) data.abstract = String(body.abstract).trim();
    if (body.authors != null) data.authors = parseAuthors(body.authors);
    if (body.year != null) data.year = Number(body.year) || existing.year;
    if (body.type != null) {
      if (!CONTENT_TYPES.includes(body.type as ContentType)) {
        return NextResponse.json({ success: false, message: 'Invalid content type' }, { status: 400 });
      }
      data.contentType = contentTypeToEnum(body.type as ContentType);
    }
    if (body.center != null) data.center = String(body.center).trim() || 'ACE-SPED';
    if (body.categories != null) {
      data.categories = Array.isArray(body.categories)
        ? body.categories.map((item: unknown) => String(item).trim()).filter(Boolean)
        : [];
    }
    if (body.journal !== undefined) data.journal = body.journal ? String(body.journal).trim() : null;
    if (body.doi !== undefined) data.doi = body.doi ? String(body.doi).trim() : null;
    if (body.sourceUrl !== undefined) {
      data.sourceUrl = body.sourceUrl ? String(body.sourceUrl).trim() : null;
    }
    if (body.isPublished != null) {
      data.isPublished = Boolean(body.isPublished);
      data.publishedAt = data.isPublished ? existing.publishedAt || new Date() : null;
    }
    if (body.isFeatured != null) data.isFeatured = Boolean(body.isFeatured);
    if (body.displayOrder != null) data.displayOrder = Number(body.displayOrder) || 0;

    const updated = await prisma.publication.update({ where: { id }, data });
    return NextResponse.json({ success: true, publication: mapDbPublication(updated) });
  } catch (error) {
    console.error('Error updating publication:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update publication' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, message: 'Publication id is required' }, { status: 400 });
    }

    await prisma.publication.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting publication:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete publication' },
      { status: 500 }
    );
  }
}
