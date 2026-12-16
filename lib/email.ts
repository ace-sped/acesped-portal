import 'server-only';
import { Resend } from 'resend';

function cleanEnv(value: string | undefined) {
  if (!value) return '';
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

// Initialize Resend with API key from environment variables
const getResend = () => {
  const apiKey = cleanEnv(process.env.RESEND_API_KEY);
  if (!apiKey) {
    console.warn('RESEND_API_KEY is not set. Email sending will be skipped.');
    return null;
  }
  return new Resend(apiKey);
};

function getEmailFrom() {
  return cleanEnv(process.env.EMAIL_FROM) || 'ACE-SPED Admissions <onboarding@resend.dev>';
}

type EmailAttachment = {
  filename: string;
  content: Buffer;
};

/** Resend returns `{ data, error }` and does not throw on API failures. */
async function sendResendEmail(params: {
  from: string;
  to: string;
  subject: string;
  html: string;
  logLabel: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
}) {
  const resend = getResend();
  if (!resend) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const { data, error } = await resend.emails.send({
    from: params.from,
    to: params.to,
    subject: params.subject,
    html: params.html,
    ...(params.replyTo ? { replyTo: params.replyTo } : {}),
    ...(params.attachments?.length ? { attachments: params.attachments } : {}),
  });

  if (error) {
    console.error(`${params.logLabel} failed:`, error, { from: params.from, to: params.to });
    const message = error.message || `Failed to send ${params.logLabel}`;
    const domainHint =
      /domain|verify|not authorized|only send testing/i.test(message)
        ? ' Verify acespedunn.edu.ng in Resend and set RESEND_API_KEY plus EMAIL_FROM on the host (local .env is not deployed).'
        : '';
    throw new Error(`${message}${domainHint}`);
  }

  console.log(`${params.logLabel} sent:`, data);
  return data;
}

interface AdmissionEmailParams {
  email: string;
  firstname: string;
  surname: string;
  programChoice: string;
  admissionSession: string;
  applicationNumber?: string | null;
}

export async function sendAdmissionApprovedEmail(params: AdmissionEmailParams) {
  if (!getResend()) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const subject = 'ACE-SPED Admission Offer & Acceptance Fee Payment';
  const greetingName = params.firstname || params.email;

  const lines: string[] = [];
  lines.push(`Dear ${greetingName},`);
  lines.push('');
  lines.push('Congratulations! 🎉');
  lines.push(
    `We are pleased to inform you that your application has been APPROVED for the program:`
  );
  lines.push(`${params.programChoice}`);
  lines.push(`- Session: ${params.admissionSession}`);
  if (params.applicationNumber) {
    lines.push(`- Application Number: ${params.applicationNumber}`);
  }
  lines.push('');
  lines.push('IMPORTANT: ACCEPTANCE FEE PAYMENT');
  lines.push('To proceed with your admission, you are required to pay an acceptance fee.');
  lines.push('You must use your Email Address and Application Number (shown above) to process this payment.');
  lines.push('');
  lines.push(
    'Please visit <a href="https://aceportal.vercel.app/acceptance">ACE-SPED Acceptance Fee Payment Portal</a> to proceed with the payment using your email and Application number.'
  );
  lines.push('');
  lines.push('Best regards,');
  lines.push('ACE-SPED Admissions Office');

  const text = lines.join('\n');
  const htmlContent = text
    .replace(/\n/g, '<br/>')
    .replace('Congratulations! 🎉', '<strong>Congratulations! 🎉</strong>')
    .replace('IMPORTANT: ACCEPTANCE FEE PAYMENT', '<strong>IMPORTANT: ACCEPTANCE FEE PAYMENT</strong>')
    .replace('Email Address and Application Number', '<strong>Email Address and Application Number</strong>');

  const html = `<div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.6;">${htmlContent}</div>`;

    await sendResendEmail({
      from: getEmailFrom(),
      to: params.email,
      subject,
      html,
      logLabel: 'Admission approval email',
    });
}

interface ApplicationReceivedEmailParams {
  email: string;
  firstname: string;
  surname: string;
  programChoice: string;
  admissionSession: string;
  applicationNumber: string;
}

export async function sendApplicationReceivedEmail(params: ApplicationReceivedEmailParams) {
  if (!getResend()) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const subject = 'Application Received - ACE-SPED';
  const greetingName = params.firstname || params.email;

  const lines: string[] = [];
  lines.push(`Dear ${greetingName},`);
  lines.push('');
  lines.push('Thank you for applying to the Africa Centre of Excellence for Sustainable Power and Energy Development (ACE-SPED).');
  lines.push('');
  lines.push('We have successfully received your application with the following details:');
  lines.push(`- Program: ${params.programChoice}`);
  lines.push(`- Session: ${params.admissionSession}`);
  if (params.applicationNumber) {
    lines.push(`- Application Number: ${params.applicationNumber}`);
  }
  lines.push('');
  lines.push('Your application will now be reviewed by our admissions committee. You will be invited to the admission exercise via email once a date for the exercise has been determined.');
  lines.push('');
  lines.push('Please log in to the Applicant Portal to complete your application fee payment if required.');
  lines.push('');
  lines.push('Best regards,');
  lines.push('ACE-SPED Admissions Office');

  const text = lines.join('\n');
  const htmlContent = text.replace(/\n/g, '<br/>');

  const html = `<div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.6;">${htmlContent}</div>`;

  await sendResendEmail({
    from: getEmailFrom(),
    to: params.email,
    subject,
    html,
    logLabel: 'Application received email',
  });
}

export interface AdmissionExerciseInviteEmailParams {
  email: string;
  firstname: string;
  surname: string;
  programChoice: string;
  admissionSession: string;
  applicationNumber?: string | null;
  /** Admission exercise date (14 working days from invite date). */
  exerciseDate: Date;
}

function formatExerciseDate(d: Date): string {
  return d.toLocaleDateString('en-GB', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export async function sendAdmissionExerciseInviteEmail(params: AdmissionExerciseInviteEmailParams) {
  if (!getResend()) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const subject = 'Invitation to ACE-SPED Admission Exercise';
  const greetingName = params.firstname || params.email;
  const exerciseDateFormatted = formatExerciseDate(params.exerciseDate);

  const lines: string[] = [];
  lines.push(`Dear ${greetingName},`);
  lines.push('');
  lines.push('You are invited to participate in the admission exercise for the Africa Centre of Excellence for Sustainable Power and Energy Development (ACE-SPED).');
  lines.push('');
  lines.push('<strong>Application details:</strong>');
  lines.push(`- Program: ${params.programChoice}`);
  lines.push(`- Session: ${params.admissionSession}`);
  if (params.applicationNumber) {
    lines.push(`- Application Number: ${params.applicationNumber}`);
  }
  lines.push('');
  lines.push(`<strong>Scheduled date:</strong> The admission exercise is scheduled for ${exerciseDateFormatted} (14 working days from the date of this invite). Time: 11:00AM`);
  lines.push('');
  lines.push('International Applicants will receive further communication with the time and online meeting link. Please ensure you are available on the scheduled date.');
  lines.push('');
  lines.push('Best regards,');
  lines.push('ACE-SPED Admissions Office');

  const text = lines.join('\n');
  const htmlContent = text.replace(/\n/g, '<br/>');

  const html = `<div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.6;">${htmlContent}</div>`;

  await sendResendEmail({
    from: getEmailFrom(),
    to: params.email,
    subject,
    html,
    logLabel: 'Admission exercise invite email',
  });
}

interface AdmissionConfirmationLetterParams {
  email: string;
  firstname: string;
  surname: string;
  programChoice?: string | null;
  admissionSession?: string | null;
  applicationNumber?: string | null;
  pdfBuffer: Buffer;
}

export async function sendAdmissionConfirmationLetterEmail(
  params: AdmissionConfirmationLetterParams
) {
  if (!getResend()) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const greetingName = `${params.firstname || ''} ${params.surname || ''}`.trim() || params.email;
  const subject = 'ACE-SPED Admission Confirmation Letter';
  const html = `
    <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.6; color: #111;">
      <p>Dear ${greetingName},</p>
      <p>Congratulations. Please find attached your <strong>Admission Confirmation Letter</strong> from ACE-SPED.</p>
      ${params.programChoice ? `<p><strong>Program:</strong> ${params.programChoice}</p>` : ''}
      ${params.admissionSession ? `<p><strong>Session:</strong> ${params.admissionSession}</p>` : ''}
      ${params.applicationNumber ? `<p><strong>Application Number:</strong> ${params.applicationNumber}</p>` : ''}
      <p>Kindly review the attached letter for next steps, including acceptance fee payment and student portal access.</p>
      <p>Best regards,<br/>ACE-SPED Admissions Office</p>
    </div>
  `;

  await sendResendEmail({
    from: getEmailFrom(),
    to: params.email,
    subject,
    html,
    logLabel: 'Admission confirmation letter email',
    attachments: [
      {
        filename: 'Admission_Confirmation_Letter.pdf',
        content: params.pdfBuffer,
      },
    ],
  });
}

interface StudentWelcomeEmailParams {
  email: string;
  firstname: string;
  surname: string;
  matricNumber: string;
  registrationNumber: string | null;
  password?: string;
  portalLink: string;
}

export async function sendStudentWelcomeEmail(params: StudentWelcomeEmailParams) {
  if (!getResend()) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const subject = 'Welcome to ACE-SPED - Student Portal Login Details';
  const greetingName = params.firstname || params.email;

  const lines: string[] = [];
  lines.push(`Dear ${greetingName},`);
  lines.push('');
  lines.push('Welcome to the Africa Centre of Excellence for Sustainable Power and Energy Development (ACE-SPED).');
  lines.push('');
  lines.push('Your student account has been successfully created. You can now access the student portal to register your courses and view your profile.');
  lines.push('');
  lines.push('<strong>Login Details:</strong>');
  lines.push(`- <strong>Portal Link:</strong> <a href="${params.portalLink}">${params.portalLink}</a>`);
  lines.push(`- <strong>Matric Number:</strong> ${params.matricNumber}`);
  if (params.registrationNumber) {
    lines.push(`- <strong>Registration Number:</strong> ${params.registrationNumber}`);
  }
  if (params.password) {
    lines.push(`- <strong>Temporal Password:</strong> ${params.password}`);
  }
  lines.push('');
  lines.push('<strong>Student Information:</strong>');
  lines.push(`- <strong>Email:</strong> ${params.email}`);
  lines.push('');
  lines.push('IMPORTANT: Please change your password immediately after your first login for security purposes.');
  lines.push('');
  lines.push('Best regards,');
  lines.push('ACE-SPED ICT Unit');

  const text = lines.join('\n');
  const htmlContent = text.replace(/\n/g, '<br/>');

  const html = `<div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.6;">${htmlContent}</div>`;

    await sendResendEmail({
      from: getEmailFrom(),
      to: params.email,
      subject,
      html,
      logLabel: 'Student welcome email',
    });
}

interface SkillApplicationReceivedEmailParams {
  email: string;
  firstname: string;
  surname: string;
  technicalInterest: string;
  applicationNumber?: string | null;
}

export async function sendSkillApplicationReceivedEmail(params: SkillApplicationReceivedEmailParams) {
  if (!getResend()) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const subject = 'IVET Application Received - ACE-SPED';
  const greetingName = params.firstname || params.email;

  const lines: string[] = [];
  lines.push(`Dear ${greetingName},`);
  lines.push('');
  lines.push('Thank you for applying to the ACE-SPED Innovation, Vocational & Entrepreneurship Training (IVET) programme.');
  lines.push('');
  lines.push('We have successfully received your application with the following details:');
  lines.push(`- Technical Interest: ${params.technicalInterest}`);
  if (params.applicationNumber) {
    lines.push(`- Application Number: ${params.applicationNumber}`);
  }
  lines.push('');
  lines.push('Our team will review your application and contact you with the next steps.');
  lines.push('');
  lines.push('Best regards,');
  lines.push('ACE-SPED Admissions Office');

  const text = lines.join('\n');
  const htmlContent = text.replace(/\n/g, '<br/>');
  const html = `<div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.6;">${htmlContent}</div>`;

  await sendResendEmail({
    from: getEmailFrom(),
    to: params.email,
    subject,
    html,
    logLabel: 'Skill application received email',
  });
}

interface StudentPasswordResetEmailParams {
  email: string;
  firstname?: string | null;
  resetLink: string;
}

export async function sendStudentPasswordResetEmail(params: StudentPasswordResetEmailParams) {
  if (!getResend()) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const greetingName = params.firstname || 'Student';
  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>Password Reset Request</h2>
      <p>Hello ${greetingName},</p>
      <p>We received a request to reset your password for the ACE-SPED Student Portal.</p>
      <p>Click the link below to reset your password. This link acts as a one-time use key and is valid for 1 hour.</p>
      <p style="margin: 20px 0;">
        <a href="${params.resetLink}" style="background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Reset Password
        </a>
      </p>
      <p style="color: #666; font-size: 14px;">If you didn't request this, you can safely ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
      <p style="color: #999; font-size: 12px;">ACE-SPED ICT Unit</p>
    </div>
  `;

  await sendResendEmail({
    from: getEmailFrom(),
    to: params.email,
    subject: 'Password Reset Request - ACE-SPED Student Portal',
    html,
    logLabel: 'Student password reset email',
  });
}

const CONTACT_INBOX = 'info@acespedunn.edu.ng';

interface ContactFormEmailParams {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function sendContactFormEmail(params: ContactFormEmailParams) {
  if (!getResend()) {
    throw new Error('RESEND_API_KEY is not set');
  }

  const safeName = escapeHtml(params.name.trim());
  const safeEmail = escapeHtml(params.email.trim());
  const safePhone = params.phone?.trim() ? escapeHtml(params.phone.trim()) : 'Not provided';
  const safeSubject = escapeHtml(params.subject.trim());
  const safeMessage = escapeHtml(params.message.trim()).replace(/\n/g, '<br/>');

  const html = `
    <div style="font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.6; color: #142034;">
      <h2 style="margin: 0 0 16px; color: #013d0c;">New Contact Form Message</h2>
      <p style="margin: 0 0 12px;">A visitor submitted a message on the ACE-SPED contact page.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
        <tr>
          <td style="padding: 8px 0; font-weight: 600; width: 120px; vertical-align: top;">Name</td>
          <td style="padding: 8px 0;">${safeName}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: 600; vertical-align: top;">Email</td>
          <td style="padding: 8px 0;"><a href="mailto:${safeEmail}">${safeEmail}</a></td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: 600; vertical-align: top;">Phone</td>
          <td style="padding: 8px 0;">${safePhone}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; font-weight: 600; vertical-align: top;">Subject</td>
          <td style="padding: 8px 0;">${safeSubject}</td>
        </tr>
      </table>
      <div style="margin-top: 8px; padding: 16px; background: #f4f6f5; border-left: 3px solid rgb(3,158,29);">
        <p style="margin: 0 0 8px; font-weight: 600;">Message</p>
        <p style="margin: 0;">${safeMessage}</p>
      </div>
      <p style="margin: 24px 0 0; color: #666; font-size: 12px;">Reply directly to this email to respond to the sender.</p>
    </div>
  `;

  await sendResendEmail({
    from: getEmailFrom(),
    to: CONTACT_INBOX,
    replyTo: params.email.trim(),
    subject: `Contact Form: ${params.subject.trim()} — ${params.name.trim()}`,
    html,
    logLabel: 'Contact form email',
  });
}
