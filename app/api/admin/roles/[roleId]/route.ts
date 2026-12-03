import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  mapPermissionStringsToFeatureSlugs,
  ROLE_DASHBOARD_ROUTES,
  roleKindFor,
  syncRoleFeatures,
} from '@/lib/app-features';

function serializeRole(role: {
  id: string;
  role: string;
  displayName: string;
  description: string;
  kind: string;
  dashboardRoute: string;
  permissions: unknown;
  features?: Array<{ featureId: string; sortOrder: number }>;
  featureModules?: Array<{ moduleId: string; sortOrder: number }>;
}) {
  return {
    id: role.id,
    role: role.role,
    displayName: role.displayName,
    description: role.description,
    kind: role.kind,
    dashboardRoute: role.dashboardRoute,
    permissions: Array.isArray(role.permissions) ? (role.permissions as string[]) : [],
    featureIds:
      role.features
        ?.slice()
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item) => item.featureId) || [],
    moduleIds:
      role.featureModules
        ?.slice()
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((item) => item.moduleId) || [],
  };
}

async function resolveFeatureIds(input: {
  featureIds?: string[];
  permissions?: string[];
}) {
  const features = await prisma.appFeature.findMany({
    select: { id: true, slug: true, name: true },
  });
  const byId = new Map(features.map((feature) => [feature.id, feature]));
  const bySlug = new Map(features.map((feature) => [feature.slug, feature]));
  const byName = new Map(features.map((feature) => [feature.name, feature]));

  if (Array.isArray(input.featureIds)) {
    return input.featureIds.filter((id) => byId.has(id));
  }

  const slugs = mapPermissionStringsToFeatureSlugs(input.permissions || []);
  const ordered: string[] = [];
  for (const slug of slugs) {
    const id = bySlug.get(slug)?.id;
    if (id && !ordered.includes(id)) ordered.push(id);
  }
  for (const permission of input.permissions || []) {
    const id = byName.get(permission)?.id || bySlug.get(permission)?.id;
    if (id && !ordered.includes(id)) ordered.push(id);
  }
  return ordered;
}

function normalizeDashboardRoute(
  dashboardRoute: unknown,
  fallback: string
) {
  if (typeof dashboardRoute !== 'string' || !dashboardRoute.trim()) return fallback;
  const trimmed = dashboardRoute.trim();
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ roleId: string }> }
) {
  try {
    const {
      displayName,
      description,
      permissions,
      featureIds,
      moduleIds,
      kind,
      dashboardRoute,
    } = await request.json();
    const { roleId } = await params;
    if (!roleId) {
      return NextResponse.json(
        { success: false, error: 'Missing roleId' },
        { status: 400 }
      );
    }

    const existingRole = await prisma.role.findUnique({
      where: { role: roleId },
    });

    const resolvedFeatureIds = await resolveFeatureIds({ featureIds, permissions });
    const resolvedModuleIds = Array.isArray(moduleIds)
      ? moduleIds.filter((id: unknown): id is string => typeof id === 'string')
      : [];

    if (existingRole) {
      await prisma.role.update({
        where: { role: roleId },
        data: {
          displayName: displayName ?? existingRole.displayName,
          description: description ?? existingRole.description,
          kind: kind === 'PORTAL' || kind === 'ADMIN' ? kind : existingRole.kind,
          dashboardRoute: normalizeDashboardRoute(
            dashboardRoute,
            existingRole.dashboardRoute
          ),
        },
      });
      await syncRoleFeatures(
        prisma,
        existingRole.id,
        resolvedFeatureIds,
        resolvedModuleIds
      );

      const updatedRole = await prisma.role.findUniqueOrThrow({
        where: { id: existingRole.id },
        include: {
          features: { orderBy: { sortOrder: 'asc' } },
          featureModules: { orderBy: { sortOrder: 'asc' } },
        },
      });

      return NextResponse.json({
        success: true,
        role: serializeRole(updatedRole),
        message: 'Role updated successfully',
      });
    }

    const created = await prisma.role.create({
      data: {
        role: roleId,
        displayName: displayName || roleId,
        description: description || '',
        kind: kind === 'PORTAL' ? 'PORTAL' : roleKindFor(roleId),
        dashboardRoute: normalizeDashboardRoute(
          dashboardRoute,
          ROLE_DASHBOARD_ROUTES[roleId] || '/admin'
        ),
        permissions: [],
      },
    });
    await syncRoleFeatures(prisma, created.id, resolvedFeatureIds, resolvedModuleIds);

    const newRole = await prisma.role.findUniqueOrThrow({
      where: { id: created.id },
      include: {
        features: { orderBy: { sortOrder: 'asc' } },
        featureModules: { orderBy: { sortOrder: 'asc' } },
      },
    });

    return NextResponse.json({
      success: true,
      role: serializeRole(newRole),
      message: 'Role created successfully',
    });
  } catch (error) {
    console.error('Error updating role:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update role' },
      { status: 500 }
    );
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ roleId: string }> }
) {
  try {
    const { roleId } = await params;
    if (!roleId) {
      return NextResponse.json(
        { success: false, error: 'Missing roleId' },
        { status: 400 }
      );
    }

    const role = await prisma.role.findUnique({
      where: { role: roleId },
      include: {
        features: { orderBy: { sortOrder: 'asc' } },
        featureModules: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!role) {
      return NextResponse.json({ success: false, message: 'Role not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      role: serializeRole(role),
    });
  } catch (error) {
    console.error('Error fetching role:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch role' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ roleId: string }> }
) {
  try {
    const { roleId } = await params;
    if (!roleId) {
      return NextResponse.json(
        { success: false, error: 'Missing roleId' },
        { status: 400 }
      );
    }

    const existing = await prisma.role.findUnique({ where: { role: roleId } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Role not found' }, { status: 404 });
    }

    await prisma.role.delete({ where: { role: roleId } });

    return NextResponse.json({
      success: true,
      message: 'Role deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting role:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete role' },
      { status: 500 }
    );
  }
}
