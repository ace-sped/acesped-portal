import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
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

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const feature = await prisma.appFeature.findUnique({
      where: { id },
      include: { modules: true, roleFeatures: { select: { roleId: true } } },
    });

    if (!feature) {
      return NextResponse.json({ success: false, message: 'Feature not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, feature: serializeFeature(feature) });
  } catch (error) {
    console.error('Error fetching app feature:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch app feature' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const existing = await prisma.appFeature.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Feature not found' }, { status: 404 });
    }

    const name = String(body.name ?? existing.name).trim();
    let route = String(body.route ?? existing.route).trim();
    if (!name || !route) {
      return NextResponse.json(
        { success: false, message: 'name and route are required' },
        { status: 400 }
      );
    }

    route = route.startsWith('/') ? route : `/${route}`;
    const duplicate = await prisma.appFeature.findFirst({
      where: {
        id: { not: id },
        route: { equals: route, mode: 'insensitive' },
      },
      select: { id: true, name: true },
    });
    if (duplicate) {
      return NextResponse.json(
        {
          success: false,
          message: `Route "${route}" is already used by "${duplicate.name}". Choose a unique route.`,
        },
        { status: 409 }
      );
    }

    const modules = Array.isArray(body.modules) ? (body.modules as ModuleInput[]) : undefined;

    await prisma.appFeature.update({
      where: { id },
      data: {
        name,
        description:
          body.description === undefined
            ? existing.description
            : String(body.description || '').trim() || null,
        route,
        type: body.type === undefined ? existing.type : toFeatureType(body.type),
        status: body.status === undefined ? existing.status : toFeatureStatus(body.status),
        sortOrder: typeof body.sortOrder === 'number' ? body.sortOrder : existing.sortOrder,
      },
    });

    if (modules) {
      await replaceFeatureModules(prisma, id, modules);
    }

    if (Array.isArray(body.roleIds)) {
      await syncFeatureRoles(
        id,
        body.roleIds.map((roleId: unknown) => String(roleId))
      );
    }

    const feature = await prisma.appFeature.findUniqueOrThrow({
      where: { id },
      include: { modules: true, roleFeatures: { select: { roleId: true } } },
    });

    return NextResponse.json({
      success: true,
      feature: serializeFeature(feature),
      message: 'Feature updated successfully',
    });
  } catch (error) {
    console.error('Error updating app feature:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update app feature' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const existing = await prisma.appFeature.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Feature not found' }, { status: 404 });
    }

    await prisma.appFeature.delete({ where: { id } });

    // Keep denormalized Role.permissions in sync with the catalog.
    const roles = await prisma.role.findMany({ select: { id: true, permissions: true } });
    await Promise.all(
      roles.map(async (role) => {
        const permissions = Array.isArray(role.permissions)
          ? (role.permissions as string[]).filter((name) => name !== existing.name)
          : [];
        if (
          Array.isArray(role.permissions) &&
          permissions.length === (role.permissions as string[]).length
        ) {
          return;
        }
        await prisma.role.update({
          where: { id: role.id },
          data: { permissions },
        });
      })
    );

    return NextResponse.json({
      success: true,
      message: 'Feature deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting app feature:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete app feature' },
      { status: 500 }
    );
  }
}
