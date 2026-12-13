import { prisma } from '@/lib/prisma';
import { isKnownSemester, isValidAcademicSession } from '@/lib/academic-session-constants';

export {
  ACADEMIC_SESSION_OPTIONS,
  SEMESTER_OPTIONS,
} from '@/lib/academic-session-constants';

const SESSION_KEY = 'active_academic_session';
const SEMESTER_KEY = 'active_semester';

async function getSettingRow(key: string) {
  return prisma.systemSetting.findUnique({
    where: { key },
    select: { value: true, updatedAt: true },
  });
}

export async function getAcademicSessionSettings() {
  const [sessionRow, semesterRow] = await Promise.all([
    getSettingRow(SESSION_KEY),
    getSettingRow(SEMESTER_KEY),
  ]);

  const academicSession = sessionRow?.value ?? '2025/2026';
  const semester = semesterRow?.value ?? 'First';

  return {
    academicSession,
    semester,
    displayText: `${academicSession} · ${semester} Semester`,
    updatedAt: {
      session: sessionRow?.updatedAt ?? null,
      semester: semesterRow?.updatedAt ?? null,
    },
  };
}

export async function setAcademicSessionSettings(academicSession: string, semester: string) {
  const sessionValue = academicSession.trim();
  const semesterValue = semester.trim();

  if (!isValidAcademicSession(sessionValue)) {
    throw new Error(
      'Invalid academic session. Use format YYYY/YYYY (e.g. 2025/2026).'
    );
  }
  if (!isKnownSemester(semesterValue)) {
    throw new Error('Invalid semester. Must be First or Second.');
  }

  const now = new Date();
  await prisma.$transaction([
    prisma.systemSetting.upsert({
      where: { key: SESSION_KEY },
      create: { key: SESSION_KEY, value: sessionValue, updatedAt: now },
      update: { value: sessionValue, updatedAt: now },
    }),
    prisma.systemSetting.upsert({
      where: { key: SEMESTER_KEY },
      create: { key: SEMESTER_KEY, value: semesterValue, updatedAt: now },
      update: { value: semesterValue, updatedAt: now },
    }),
  ]);

  return { academicSession: sessionValue, semester: semesterValue };
}