const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
(async () => {
  const students = await prisma.student.findMany({
    include: {
      personalInfo: true,
      application: {
        select: {
          id: true,
          applicationNumber: true,
          status: true,
          transcriptFile: true,
          certificateFile: true,
          proposalFile: true,
          avatar: true,
        },
      },
      documents: true,
      education: true,
    },
  });
  console.log(JSON.stringify(students.map((s) => ({
    id: s.id,
    matric: s.matricNumber,
    email: s.personalInfo?.email,
    docs: s.documents,
    application: s.application,
    educationFiles: s.education?.map((e) => ({ transcriptFile: e.transcriptFile, certificateFile: e.certificateFile })),
  })), null, 2));
  await prisma.$disconnect();
})().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
