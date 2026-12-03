import { promises as fs } from 'fs';
import path from 'path';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import { prisma } from '@/lib/prisma';
import type { AdmissionLetterData } from '@/lib/admission-confirmation-letter-types';

export type { AdmissionLetterData } from '@/lib/admission-confirmation-letter-types';

function ordinalDay(day: number): string {
  if (day > 3 && day < 21) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

export function formatAdmissionLetterDate(date = new Date()): string {
  const day = ordinalDay(date.getDate());
  const month = date.toLocaleString('en-GB', { month: 'long' });
  const year = date.getFullYear();
  return `${day} ${month}, ${year}`;
}

export function generateTemporalPassword(length = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function buildAdmissionRefNumber(applicationNumber: string | null | undefined): string {
  const stamp = new Date();
  const ymd = `${stamp.getFullYear()}${String(stamp.getMonth() + 1).padStart(2, '0')}${String(
    stamp.getDate()
  ).padStart(2, '0')}`;
  const appNo = (applicationNumber || 'NEW').replace(/\s+/g, '');
  return `ACE-SPED/ADM/${appNo}/${ymd}`;
}

function resolveProgramTypeCode(programType: string, programLevel?: string | null): string {
  const appProgramType = (programType || '').toUpperCase();
  if (appProgramType.includes('PHD') || appProgramType.includes('DOCTOR') || appProgramType.includes('PH.D')) {
    return 'P';
  }
  if (appProgramType.includes('MSC') || appProgramType.includes('MASTER') || appProgramType.includes('M.SC')) {
    return 'M';
  }
  if (appProgramType.includes('PGD') || appProgramType.includes('DIPLOMA')) {
    return 'D';
  }

  const level = (programLevel || '').toUpperCase();
  if (level === 'PHD') return 'P';
  if (level === 'MSC' || level === 'MASTERS' || level === 'MASTERS_AND_PHD') return 'M';
  if (level === 'PGD') return 'D';
  return 'M';
}

export async function generateNextMatricNumber(params: {
  programType: string;
  programChoice: string;
}): Promise<{ matricNumber: string; programId: string | null }> {
  const program = await prisma.program.findFirst({
    where: {
      title: {
        contains: params.programChoice,
        mode: 'insensitive',
      },
    },
  });

  const year = new Date().getFullYear();
  const programTypeCode = resolveProgramTypeCode(params.programType, program?.level);
  const matricPrefix = `PG/ACE-SPED/${year}/${programTypeCode}/`;

  const lastStudent = await prisma.student.findFirst({
    where: {
      matricNumber: {
        startsWith: matricPrefix,
      },
    },
    orderBy: {
      matricNumber: 'desc',
    },
  });

  let sequence = 1;
  if (lastStudent?.matricNumber) {
    const parts = lastStudent.matricNumber.split('/');
    const lastSequence = parseInt(parts[parts.length - 1] || '0', 10);
    if (!Number.isNaN(lastSequence)) {
      sequence = lastSequence + 1;
    }
  }

  return {
    matricNumber: `${matricPrefix}${sequence.toString().padStart(4, '0')}`,
    programId: program?.id ?? null,
  };
}

export async function resolveAdmissionLetterData(
  applicationId: string,
  options?: {
    temporalPassword?: string | null;
    matricNumber?: string | null;
    refNumber?: string | null;
    letterDateIso?: string | null;
    portalOrigin?: string | null;
  }
): Promise<AdmissionLetterData> {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      student: {
        select: {
          id: true,
          matricNumber: true,
        },
      },
    },
  });

  if (!application) {
    throw new Error('Application not found');
  }

  const alreadyMigrated = Boolean(application.student);
  const matricNumber =
    application.student?.matricNumber ||
    options?.matricNumber ||
    (
      await generateNextMatricNumber({
        programType: application.programType,
        programChoice: application.programChoice,
      })
    ).matricNumber;

  // Prefer an explicitly provided password so letter credentials always match login.
  const temporalPassword =
    (options?.temporalPassword && String(options.temporalPassword).trim()) ||
    (alreadyMigrated ? null : generateTemporalPassword());

  const letterDateIso = options?.letterDateIso || new Date().toISOString();
  const letterDate = formatAdmissionLetterDate(new Date(letterDateIso));
  const refNumber = options?.refNumber || buildAdmissionRefNumber(application.applicationNumber);
  const portalLink = `${(options?.portalOrigin || 'https://www.acespedunn.edu.ng').replace(
    /\/$/,
    ''
  )}/students/login`;

  const studentName = [application.firstname, application.surname]
    .filter(Boolean)
    .join(' ')
    .trim();

  return {
    applicationId: application.id,
    email: application.email,
    studentName,
    programType: application.programType,
    programChoice: application.programChoice,
    admissionSession: application.admissionSession,
    applicationNumber: application.applicationNumber || 'N/A',
    matricNumber,
    temporalPassword,
    refNumber,
    letterDate,
    letterDateIso,
    portalLink,
    alreadyMigrated,
    studentId: application.student?.id ?? null,
  };
}

const TEMPLATE_PATH = path.join(
  process.cwd(),
  'public',
  'documents',
  'Admission_Confirmation_Letter.pdf'
);

function coverAndWrite(
  page: ReturnType<PDFDocument['getPages']>[number],
  text: string,
  x: number,
  y: number,
  size: number,
  font: Awaited<ReturnType<PDFDocument['embedFont']>>,
  options?: {
    coverWidth?: number;
    highlight?: boolean;
    maxWidth?: number;
  }
) {
  const measured = font.widthOfTextAtSize(text, size);
  const coverWidth = Math.max(options?.coverWidth ?? 0, measured + 4, 24);
  const coverHeight = size + 4;

  page.drawRectangle({
    x: x - 1,
    y: y - 2.5,
    width: coverWidth,
    height: coverHeight,
    color: rgb(1, 1, 1),
  });

  if (options?.highlight !== false) {
    page.drawRectangle({
      x: x - 1,
      y: y - 2.5,
      width: measured + 3,
      height: coverHeight,
      color: rgb(1, 0.97, 0.62),
    });
  }

  page.drawText(text, {
    x,
    y,
    size,
    font,
    color: rgb(0.05, 0.05, 0.05),
    maxWidth: options?.maxWidth,
  });
}

/**
 * Build the admission confirmation letter by overlaying filled student fields onto the
 * official letterhead template (header, footer, watermark, logos, signature preserved).
 */
export async function buildAdmissionConfirmationLetterPdf(
  data: AdmissionLetterData
): Promise<Buffer> {
  const templateBytes = await fs.readFile(TEMPLATE_PATH);
  const pdfDoc = await PDFDocument.load(templateBytes);
  const page = pdfDoc.getPages()[0];
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Coordinates measured from the official template (origin: bottom-left).
  // Ref: [auto generate]
  coverAndWrite(page, data.refNumber, 94.7, 611.6, 10.6, font, { coverWidth: 220 });

  // Date: [Current date]
  coverAndWrite(page, data.letterDate, 484.1, 616.5, 11, font, {
    coverWidth: 120,
  });

  // Congratulations! [student name]
  coverAndWrite(page, data.studentName, 156.3, 564, 12, fontBold, {
    coverWidth: 360,
    maxWidth: 360,
  });

  // Replace "[Program Type] in [program]" with program name only
  coverAndWrite(page, data.programChoice, 72, 476.8, 12, fontBold, {
    coverWidth: 480,
    maxWidth: 480,
  });

  // Cover template "Session: 2026/2027" and rewrite with live session
  page.drawRectangle({
    x: 77,
    y: 457,
    width: 210,
    height: 16,
    color: rgb(1, 1, 1),
  });
  page.drawText('Session: ', {
    x: 78,
    y: 459.7,
    size: 12,
    font,
    color: rgb(0.05, 0.05, 0.05),
  });
  coverAndWrite(
    page,
    data.admissionSession,
    78 + font.widthOfTextAtSize('Session: ', 12),
    459.7,
    12,
    font,
    { coverWidth: 120 }
  );

  // Application Number value
  coverAndWrite(page, data.applicationNumber, 177.6, 442.5, 12, font, {
    coverWidth: 220,
  });

  // Portal Link (replace hardcoded template URL with the live portal origin)
  coverAndWrite(page, data.portalLink, 135, 304.7, 10, font, {
    coverWidth: 360,
    maxWidth: 360,
  });

  // Matric Number
  coverAndWrite(page, data.matricNumber, 153, 287.6, 12, fontBold, {
    coverWidth: 260,
  });

  // Temporal Password
  coverAndWrite(
    page,
    data.temporalPassword || '(already issued)',
    177.6,
    270.3,
    12,
    fontBold,
    { coverWidth: 220 }
  );

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}
