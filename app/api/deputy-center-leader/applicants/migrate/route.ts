import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { jwtVerify } from 'jose';
import { sendStudentWelcomeEmail } from '@/lib/email';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'your-secret-key-change-in-production'
);

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const token = request.cookies.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    try {
      const { payload } = await jwtVerify(token, JWT_SECRET);
      const userRole = payload.role as string;

      // Check if user has Deputy Center Leader role
      if (userRole !== 'Deputy_Center_Leader' && userRole !== 'SUPER_ADMIN' && userRole !== 'Center_Leader') {
        return NextResponse.json(
          { success: false, message: 'Unauthorized. Deputy Center Leader access required.' },
          { status: 403 }
        );
      }
    } catch {
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { applicationId } = body;
    const requestedMatricNumber =
      typeof body.matricNumber === 'string' ? body.matricNumber.trim() : '';
    const requestedTemporalPassword =
      typeof body.temporalPassword === 'string' ? body.temporalPassword.trim() : '';
    const skipWelcomeEmail = Boolean(body.skipWelcomeEmail);

    if (!applicationId) {
      return NextResponse.json(
        { success: false, message: 'Application ID is required' },
        { status: 400 }
      );
    }

    // Fetch the application
    const application = await prisma.application.findUnique({
      where: { id: applicationId },
    });

    if (!application) {
      return NextResponse.json(
        { success: false, message: 'Application not found' },
        { status: 404 }
      );
    }

    // Check if application is approved
    if (application.status !== 'APPROVED') {
      return NextResponse.json(
        { success: false, message: 'Only approved applications can be migrated to student' },
        { status: 400 }
      );
    }

    // Check if student record already exists for this application
    const existingStudent = await prisma.student.findUnique({
      where: { applicationId: application.id },
    });

    if (existingStudent) {
      return NextResponse.json(
        { success: false, message: 'Student record already exists for this application' },
        { status: 400 }
      );
    }

    // Students are stored in the `students` table (NOT `users`).
    // Prefer credentials already shown on the confirmation letter so login details match.
    const bcrypt = require('bcryptjs');
    const { generateNextMatricNumber, generateTemporalPassword } = await import(
      '@/lib/admission-confirmation-letter'
    );
    const temporalPassword = requestedTemporalPassword || generateTemporalPassword();
    const hashedStudentPassword = await bcrypt.hash(temporalPassword, 10);

    // Find the program by title matching programChoice
    const program = await prisma.program.findFirst({
      where: {
        title: {
          contains: application.programChoice,
          mode: 'insensitive',
        },
      },
    });

    if (!program) {
      return NextResponse.json(
        { success: false, message: `Program not found for: ${application.programChoice}` },
        { status: 404 }
      );
    }

    let matricNumber = requestedMatricNumber;
    if (matricNumber) {
      const conflictingStudent = await prisma.student.findUnique({
        where: { matricNumber },
        select: { id: true },
      });
      if (conflictingStudent) {
        return NextResponse.json(
          {
            success: false,
            message: `Matric number ${matricNumber} is already assigned. Re-open the migrate modal to refresh credentials.`,
          },
          { status: 409 }
        );
      }
    } else {
      const generated = await generateNextMatricNumber({
        programType: application.programType,
        programChoice: application.programChoice,
      });
      matricNumber = generated.matricNumber;
    }
    console.log('[Migrate] Using matric number:', matricNumber);

    // Legacy registration number support (can be same as matric or null)
    let registrationNumber: string | null = null;

    // Create student record with all related data in a transaction
    console.log('[Migrate] Checking application data size...');
    console.log('[Migrate] Transcript size:', application.transcriptFile?.length || 0);
    console.log('[Migrate] Certificate size:', application.certificateFile?.length || 0);
    console.log('[Migrate] ID File size:', application.nationalIdFile?.length || 0);

    console.log('[Migrate] Starting transaction to create student...');
    const student = await prisma.$transaction(async (tx) => {
      // Create student
      console.log('[Migrate] Creating student record...');
      const studentData: any = {
        applicationId: application.id,
        matricNumber: matricNumber,
        status: 'ACTIVE',
        password: hashedStudentPassword,
      };

      if (registrationNumber) {
        studentData.registrationNumber = registrationNumber;
      }

      const newStudent = await tx.student.create({
        data: studentData,
      });
      await tx.$executeRaw`
        UPDATE students
        SET "issuedPassword" = ${temporalPassword}
        WHERE id = ${newStudent.id}
      `;
      console.log('[Migrate] Student record created. ID:', newStudent.id);

      // Create personal info
      console.log('[Migrate] Creating personal info...');
      await tx.studentPersonalInfo.create({
        data: {
          studentId: newStudent.id,
          email: application.email,
          firstname: application.firstname,
          surname: application.surname,
          middlename: application.middlename,
          maidenName: application.maidenName,
          nationalId: application.nationalId,
          nationalIdFile: application.nationalIdFile,
          maritalStatus: application.maritalStatus,
          dateOfBirth: application.dateOfBirth,
          gender: application.gender,
          nationality: application.nationality,
          phoneNumber: application.phoneNumber,
          alternatePhone: application.alternatePhone,
          address: application.address,
          homeAddress: application.homeAddress,
          homeTown: application.homeTown,
          city: application.city,
          state: application.state,
          country: application.country,
          postalCode: application.postalCode,
          religion: application.religion,
          avatar: application.avatar,
        },
      });
      console.log('[Migrate] Personal info created');

      // Create student programme
      console.log('[Migrate] Creating student programme...');
      await tx.studentProgramme.create({
        data: {
          studentId: newStudent.id,
          programId: program.id,
          admissionSession: application.admissionSession,
          modeOfStudy: application.modeOfStudy,
          status: 'ADMITTED',
        },
      });
      console.log('[Migrate] Student programme created');

      // Create next of kin
      console.log('[Migrate] Creating next of kin...');
      await tx.studentNextOfKin.create({
        data: {
          studentId: newStudent.id,
          firstname: application.kinFirstname,
          surname: application.kinSurname,
          relationship: application.kinRelationship,
          phone: application.kinPhone,
          email: application.kinEmail,
          address: application.kinAddress,
        },
      });
      console.log('[Migrate] Next of kin created');

      // Create education history
      console.log('[Migrate] Creating education history...');
      await tx.studentEducationHistory.create({
        data: {
          studentId: newStudent.id,
          institutionName: application.previousInstitution,
          qualification: application.previousDegree,
          fieldOfStudy: application.previousFieldOfStudy,
          endYear: application.previousGraduationYear,
          grade: application.previousGPA,
          transcriptFile: application.transcriptFile,
          certificateFile: application.certificateFile,
        },
      });
      console.log('[Migrate] Education history created');

      // Create employment history if employed
      if (application.employmentStatus === 'EMPLOYED' && application.currentEmployer) {
        console.log('[Migrate] Creating employment history...');
        await tx.studentEmploymentHistory.create({
          data: {
            studentId: newStudent.id,
            employerName: application.currentEmployer,
            jobTitle: application.jobTitle,
            employmentStatus: application.employmentStatus,
            startDate: application.employmentStartDate,
            endDate: application.employmentEndDate,
          },
        });
        console.log('[Migrate] Employment history created');
      }

      return newStudent;
    }, {
      maxWait: 5000,
      timeout: 20000,
    });
    console.log('[Migrate] Transaction completed successfully');

    // Send welcome email with login details (skipped when confirmation letter is sent separately)
    let emailSent = false;
    let emailError: string | null = null;
    if (!skipWelcomeEmail) {
      try {
        const portalLink = `${request.nextUrl.origin}/students/login`;
        await sendStudentWelcomeEmail({
          email: application.email,
          firstname: application.firstname,
          surname: application.surname,
          matricNumber: matricNumber,
          registrationNumber: student.registrationNumber || null,
          password: temporalPassword,
          portalLink,
        });
        emailSent = true;
        console.log('[Migrate] Student confirmation email sent via Resend to:', application.email);
      } catch (error) {
        emailError = error instanceof Error ? error.message : 'Failed to send confirmation email';
        console.error('[Migrate] Failed to send welcome email:', emailError);
      }
    }

    return NextResponse.json({
      success: true,
      message: emailSent
        ? 'Applicant successfully migrated to student. Confirmation email sent.'
        : skipWelcomeEmail
          ? 'Applicant successfully migrated to student.'
          : 'Applicant successfully migrated to student, but the confirmation email could not be sent.',
      emailSent,
      emailError,
      temporalPassword,
      student: {
        id: student.id,
        matricNumber: student.matricNumber,
        registrationNumber: student.registrationNumber,
      },
    });
  } catch (error) {
    console.error('Error migrating applicant to student:', error);
    return NextResponse.json(
      {
        success: false,
        message: `Failed to migrate applicant: ${error instanceof Error ? error.message : String(error)}`,
      },
      { status: 500 }
    );
  }
}
