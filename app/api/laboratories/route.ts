import { NextResponse } from 'next/server';
import { ensureLaboratories } from '@/lib/laboratories';
import { asStringList } from '@/lib/laboratories-shared';
import { apiErrorPayload } from '@/lib/friendly-error';

export async function GET() {
  try {
    const labs = await ensureLaboratories();
    const laboratories = labs
      .filter((lab) => lab.isActive)
      .map((lab) => ({
        id: lab.id,
        name: lab.name,
        slug: lab.slug,
        description: lab.description,
        icon: lab.icon,
        color: lab.color,
        image: lab.image,
        equipment: asStringList(lab.equipment),
        researchAreas: asStringList(lab.researchAreas),
        capacity: lab.capacity,
        location: lab.location,
        displayOrder: lab.displayOrder,
      }));

    return NextResponse.json({
      success: true,
      laboratories,
    });
  } catch (error) {
    console.error('Error fetching laboratories:', error);
    return NextResponse.json(
      apiErrorPayload(error, 'Unable to load laboratories. Please try again.'),
      { status: 503 }
    );
  }
}
