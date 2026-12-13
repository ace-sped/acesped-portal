import { NextRequest, NextResponse } from 'next/server';
import { sendContactFormEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const subject = typeof body.subject === 'string' ? body.subject.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!name || !email || !subject || !message) {
      return NextResponse.json(
        { success: false, message: 'Name, email, subject, and message are required.' },
        { status: 400 }
      );
    }

    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    if (!emailOk) {
      return NextResponse.json(
        { success: false, message: 'Please provide a valid email address.' },
        { status: 400 }
      );
    }

    if (message.length > 5000) {
      return NextResponse.json(
        { success: false, message: 'Message is too long. Please keep it under 5000 characters.' },
        { status: 400 }
      );
    }

    await sendContactFormEmail({
      name,
      email,
      phone: phone || undefined,
      subject,
      message,
    });

    return NextResponse.json({
      success: true,
      message: 'Thank you for contacting us! We will get back to you soon.',
    });
  } catch (error) {
    console.error('Contact form error:', error);
    const raw = error instanceof Error ? error.message : 'Failed to send message';
    return NextResponse.json(
      {
        success: false,
        message:
          /RESEND_API_KEY|domain|verify|not authorized/i.test(raw)
            ? 'Email service is temporarily unavailable. Please email info@acespedunn.edu.ng directly.'
            : 'Failed to send your message. Please try again or email info@acespedunn.edu.ng.',
      },
      { status: 500 }
    );
  }
}
