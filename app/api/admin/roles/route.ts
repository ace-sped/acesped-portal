import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_APP_FEATURES,
  ensureDefaultAppFeatures,
  mapPermissionStringsToFeatureSlugs,
  ROLE_DASHBOARD_ROUTES,
  roleKindFor,
  syncRoleFeatures,
} from '@/lib/app-features';

const DEFAULT_ROLES: Array<{
  role: string;
  displayName: string;
  description: string;
  permissions: string[];
}> = [
  {
    role: 'SUPER_ADMIN',
    displayName: 'Super Administrator',
    description:
      'Has complete control over the entire portal with unrestricted access to all features and settings.',
    permissions: DEFAULT_APP_FEATURES.map((feature) => feature.name),
  },
  {
    role: 'Center_Leader',
    displayName: 'Center Leader',
    description: 'Oversees center operations and manages staff within their department.',
    permissions: [
      'Dashboard',
      'Profile',
      'Administration',
      'Manage Programs',
      'Reports',
      'Share Docs',
    ],
  },
  {
    role: 'Center_Secretary',
    displayName: 'Center Secretary',
    description: 'Provides administrative support and coordinates center activities.',
    permissions: ['Dashboard', 'Profile', 'Reports'],
  },
  {
    role: 'Deputy_Center_Leader',
    displayName: 'Deputy Center Leader',
    description: 'Assists the center leader in managing operations and programs.',
    permissions: ['Dashboard', 'Profile', 'Admissions', 'Manage Programs', 'Reports'],
  },
  {
    role: 'Academic_Program_Coordinator',
    displayName: 'Academic Program Coordinator',
    description: 'Coordinates academic programs and manages course offerings.',
    permissions: ['Dashboard', 'Profile', 'Manage Programs', 'Admissions', 'Reports'],
  },
  {
    role: 'Applied_Research_Coordinator',
    displayName: 'Applied Research Coordinator',
    description:
      'Aligns applied research initiatives with institutional goals and partnerships.',
    permissions: ['Dashboard', 'Profile', 'Reports', 'Share Docs'],
  },
  {
    role: 'Head_of_Program',
    displayName: 'Head of Program',
    description: 'Leads specific academic programs and manages program-level operations.',
    permissions: ['Dashboard', 'Profile', 'Manage Programs', 'Admissions'],
  },
  {
    role: 'Lecturer',
    displayName: 'Lecturer',
    description: 'Teaches courses and manages student assessments.',
    permissions: ['Dashboard', 'Profile'],
  },
  {
    role: 'Student',
    displayName: 'Student',
    description: 'Enrolled student with access to learning materials and courses.',
    permissions: ['Dashboard', 'Profile'],
  },
  {
    role: 'Applicant',
    displayName: 'Applicant',
    description: 'Prospective student applying for admission.',
    permissions: ['Dashboard', 'Profile'],
  },
  {
    role: 'PG_Rep',
    displayName: 'PG Representative',
    description: 'Represents postgraduate students and supports academic engagement.',
    permissions: ['Dashboard', 'Profile'],
  },
  {
    role: 'Staff',
    displayName: 'Staff',
    description: 'Administrative and support staff member.',
    permissions: ['Dashboard', 'Profile'],
  },
  {
    role: 'Head_of_Finance',
    displayName: 'Head of Finance',
    description: 'Manages financial operations and budgets.',
    permissions: ['Dashboard', 'Profile', 'Reports'],
  },
  {
    role: 'Industrial_Liaison_Officer',
    displayName: 'Industrial Liaison Officer',
    description: 'Manages industry partnerships and internship programs.',
    permissions: ['Dashboard', 'Profile', 'Reports', 'Share Docs'],
  },
  {
    role: 'Head_of_Innovation',
    displayName: 'Head of Innovation',
    description:
      'Oversees innovation strategies, research commercialization, and patenting processes.',
    permissions: ['Dashboard', 'Profile', 'Reports', 'Share Docs'],
  },
  {
    role: 'ICT',
    displayName: 'ICT',
    description: 'Manages portal content, media, hero slides, news, and DLI records.',
    permissions: [
      'Dashboard',
      'Profile',
      'DLIs',
      'Manage News',
      'Manage Youtube',
      'Manage Hero',
    ],
  },
  {
    role: 'Data_Scientist',
    displayName: 'Data Scientist',
    description:
      'Analyses portal enrolment, admissions, and fee metrics; manages headline statistics and reports.',
    permissions: ['Dashboard', 'Profile', 'Reports', 'Headline Stats'],
  },
  {
    role: 'Monitoring_and_Evaluation_Officer',
    displayName: 'Monitoring and Evaluation Officer',
    description: 'Tracks institutional performance indicators and evaluation activities.',
    permissions: ['Dashboard', 'Profile', 'Reports', 'DLIs'],
  },
];

function serializeRole(
  role: {
    id: string;
    role: string;
    displayName: string;
    description: string;
    kind: string;
    dashboardRoute: string;
    permissions: unknown;
    features?: Array<{ featureId: string; sortOrder: number; feature?: { id: string; name: string } }>;
    featureModules?: Array<{ moduleId: string; sortOrder: number }>;
  }
) {
  const featureIds =
    role.features
      ?.slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => item.featureId) || [];
  const moduleIds =
    role.featureModules
      ?.slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => item.moduleId) || [];

  return {
    id: role.id,
    role: role.role,
    displayName: role.displayName,
    description: role.description,
    kind: role.kind,
    dashboardRoute: role.dashboardRoute,
    permissions: Array.isArray(role.permissions) ? (role.permissions as string[]) : [],
    featureIds,
    moduleIds,
    userCount: 0,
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

  if (Array.isArray(input.featureIds) && input.featureIds.length) {
    return input.featureIds.filter((id) => byId.has(id));
  }

  const slugs = mapPermissionStringsToFeatureSlugs(input.permissions || []);
  const fromPermissions = (input.permissions || [])
    .map((permission) => byName.get(permission)?.id || bySlug.get(permission)?.id)
    .filter((id): id is string => Boolean(id));

  const ordered: string[] = [];
  for (const slug of slugs) {
    const id = bySlug.get(slug)?.id;
    if (id && !ordered.includes(id)) ordered.push(id);
  }
  for (const id of fromPermissions) {
    if (!ordered.includes(id)) ordered.push(id);
  }
  return ordered;
}

export async function GET() {
  try {
    const roles = await prisma.role.findMany({
      include: {
        features: {
          include: { feature: { select: { id: true, name: true } } },
          orderBy: { sortOrder: 'asc' },
        },
        featureModules: {
          orderBy: { sortOrder: 'asc' },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({
      success: true,
      roles: roles.map(serializeRole),
    });
  } catch (error) {
    console.error('Error fetching roles:', error);
    const fallbackRoles = DEFAULT_ROLES.map((role) => ({
      ...role,
      id: role.role,
      kind: roleKindFor(role.role),
      dashboardRoute: ROLE_DASHBOARD_ROUTES[role.role] || '/admin',
      featureIds: [],
      userCount: 0,
    }));

    return NextResponse.json({
      success: true,
      roles: fallbackRoles,
      message: 'Loaded default roles (Database offline)',
    });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    if (body && body.displayName) {
      const {
        displayName,
        description,
        permissions,
        featureIds,
        moduleIds,
        kind,
        dashboardRoute,
      } = body;

      const roleSlug = String(displayName)
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');

      const existing = await prisma.role.findUnique({ where: { role: roleSlug } });
      if (existing) {
        return NextResponse.json(
          { success: false, message: 'A role with this name already exists' },
          { status: 400 }
        );
      }

      const resolvedFeatureIds = await resolveFeatureIds({ featureIds, permissions });
      const resolvedModuleIds = Array.isArray(moduleIds)
        ? moduleIds.filter((id: unknown): id is string => typeof id === 'string')
        : [];
      const created = await prisma.role.create({
        data: {
          role: roleSlug,
          displayName: String(displayName).trim(),
          description: description || '',
          kind: kind === 'PORTAL' ? 'PORTAL' : roleKindFor(roleSlug),
          dashboardRoute:
            typeof dashboardRoute === 'string' && dashboardRoute.trim()
              ? dashboardRoute.trim().startsWith('/')
                ? dashboardRoute.trim()
                : `/${dashboardRoute.trim()}`
              : ROLE_DASHBOARD_ROUTES[roleSlug] || '/admin',
          permissions: [],
        },
      });
      await syncRoleFeatures(prisma, created.id, resolvedFeatureIds, resolvedModuleIds);
      const newRole = await prisma.role.findUniqueOrThrow({
        where: { id: created.id },
        include: {
          features: {
            include: { feature: { select: { id: true, name: true } } },
            orderBy: { sortOrder: 'asc' },
          },
          featureModules: { orderBy: { sortOrder: 'asc' } },
        },
      });

      return NextResponse.json({
        success: true,
        role: serializeRole(newRole),
        message: 'Role created successfully',
      });
    }

    await ensureDefaultAppFeatures();

    for (const roleData of DEFAULT_ROLES) {
      const featureIds = await resolveFeatureIds({ permissions: roleData.permissions });
      const role = await prisma.role.upsert({
        where: { role: roleData.role },
        update: {
          displayName: roleData.displayName,
          description: roleData.description,
          kind: roleKindFor(roleData.role),
          dashboardRoute: ROLE_DASHBOARD_ROUTES[roleData.role] || '/admin',
        },
        create: {
          role: roleData.role,
          displayName: roleData.displayName,
          description: roleData.description,
          kind: roleKindFor(roleData.role),
          dashboardRoute: ROLE_DASHBOARD_ROUTES[roleData.role] || '/admin',
          permissions: roleData.permissions,
        },
      });
      await syncRoleFeatures(prisma, role.id, featureIds);
    }

    return NextResponse.json({
      success: true,
      message: 'Default roles initialized successfully',
    });
  } catch (error) {
    console.error('Error in roles API:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to process request' },
      { status: 500 }
    );
  }
}
