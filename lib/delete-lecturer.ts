import { prisma } from '@/lib/prisma';

export async function deleteLecturerById(id: string) {
  const existing = await prisma.lecturer.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existing) {
    return { ok: false as const, status: 404, message: 'Lecturer not found' };
  }

  await prisma.$transaction(async (tx) => {
    await tx.studentProgramme.updateMany({
      where: { supervisorId: id },
      data: { supervisorId: null },
    });
    await tx.studentProgramme.updateMany({
      where: { internalExaminer1Id: id },
      data: { internalExaminer1Id: null },
    });
    await tx.studentProgramme.updateMany({
      where: { internalExaminer2Id: id },
      data: { internalExaminer2Id: null },
    });
    await tx.studentProgramme.updateMany({
      where: { externalExaminerId: id },
      data: { externalExaminerId: null },
    });
    await tx.lecturerPayment.deleteMany({ where: { lecturerId: id } });
    await tx.resultSubmission.deleteMany({ where: { lecturerId: id } });
    await tx.lecturer.update({
      where: { id },
      data: { coursesTaught: { set: [] } },
    });
    await tx.lecturer.delete({ where: { id } });
  });

  return { ok: true as const };
}
