import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  ensureDefaultAppFeatures,
  replaceFeatureModules,
  serializeFeature,
  syncFeatureRoles,
  type ModuleInput,
} from '@/lib/app-features';

function toFeatureType(value: unknown): 'PAGE' | 'MENU' {
  const normalized = String(value || '').toUpperCase();
  if (normalized === 'MENU' || normalized === 'PAGE') return normalized;
  if (String(value).toLowerCase() === 'menu') return 'MENU';
  return 'PAGE';
}

function toFeatureStatus(value: unknown): 'ACTIVE' | 'INACTIVE' {
  const normalized = String(value || '').toUpperCase();
  if (normalized === 'INACTIVE' || String(value).toLowerCase() === 'inactive') return 'INACTIVE';
  return 'ACTIVE';
}

function slugify(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function buildUniqueRoute(name: string, preferredRoute?: string) {
  const slug = slugify(name) || `feature-${Date.now()}`;
  const preferred = String(preferredRoute || '').trim();
  const base = preferred
    ? preferred.startsWith('/')
      ? preferred
      : `/${preferred}`
    : `/admin/${slug}`;

  const existing = await prisma.appFeature.findMany({
    select: { route: true },
  });
  const taken = new Set(existing.map((feature) => feature.route.trim().toLowerCase()));

  if (!taken.has(base.toLowerCase())) return base;

  let index = 2;
  while (taken.has(`${base}-${index}`.toLowerCase())) {
    index += 1;
  }
  return `${base}-${index}`;
}

export async function GET() {
  try {
    let features = await prisma.appFeature.findMany({
      include: { modules: true, roleFeatures: { select: { roleId: true } } },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    if (features.length === 0) {
      await ensureDefaultAppFeatures();
      features = await prisma.appFeature.findMany({
        include: { modules: true, roleFeatures: { select: { roleId: true } } },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });
    }

    return NextResponse.json({
      success: true,
      features: features.map(serializeFeature),
    });
  } catch (error) {
    console.error('Error fetching app features:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch app features' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json(
        { success: false, message: 'name is required' },
        { status: 400 }
      );
    }

    let slug = String(body.slug || slugify(name));
    if (!slug) slug = `feature-${Date.now()}`;

    const existing = await prisma.appFeature.findUnique({ where: { slug } });
    if (existing) {
      slug = `${slug}-${Date.now()}`;
    }

    const route = await buildUniqueRoute(name, body.route);

    const maxSort = await prisma.appFeature.aggregate({ _max: { sortOrder: true } });
    const sortOrder =
      typeof body.sortOrder === 'number' ? body.sortOrder : (maxSort._max.sortOrder ?? -1) + 1;

    const modules = Array.isArray(body.modules) ? (body.modules as ModuleInput[]) : [];

    const created = await prisma.appFeature.create({
      data: {
        slug,
        name,
        description: body.description?.trim() || null,
        route,
        type: toFeatureType(body.type),
        status: toFeatureStatus(body.status),
        sortOrder,
      },
    });
    if (modules.length) {
      await replaceFeatureModules(prisma, created.id, modules);
    }

    if (Array.isArray(body.roleIds)) {
      await syncFeatureRoles(
        created.id,
        body.roleIds.map((id: unknown) => String(id))
      );
    }

    const feature = await prisma.appFeature.findUniqueOrThrow({
      where: { id: created.id },
      include: { modules: true, roleFeatures: { select: { roleId: true } } },
    });

    return NextResponse.json({
      success: true,
      feature: serializeFeature(feature),
      message: 'Feature created successfully',
    });
  } catch (error) {
    console.error('Error creating app feature:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create app feature' },
      { status: 500 }
    );
  }
}
