'use client';

import type { ReactNode } from 'react';
import type { AdmissionLetterData } from '@/lib/admission-confirmation-letter-types';

function Highlight({ children }: { children: ReactNode }) {
  return (
    <mark className="rounded-sm bg-amber-200 px-1 py-0.5 font-semibold text-gray-900 [box-decoration-break:clone]">
      {children}
    </mark>
  );
}

export default function AdmissionConfirmationLetterPreview({
  data,
}: {
  data: AdmissionLetterData;
}) {
  return (
    <div
      className="relative mx-auto overflow-hidden bg-[#fcfcfa] text-gray-900 shadow-sm"
      style={{
        width: '100%',
        maxWidth: '816px',
        minHeight: '1056px',
        fontFamily: 'Arial Narrow, Arial, Helvetica, sans-serif',
      }}
    >
      <img
        src="/documents/letter-assets/watermark.jpg"
        alt=""
        className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 object-contain opacity-[0.12]"
      />

      <div className="relative z-10 px-8 pb-8 pt-6 sm:px-10">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/documents/letter-assets/world-bank.jpg"
              alt="World Bank"
              className="h-14 w-14 object-contain"
            />
            <img
              src="/documents/letter-assets/unn-crest.jpg"
              alt="UNN"
              className="h-12 w-12 object-contain"
            />
          </div>
          <img
            src="/documents/letter-assets/ace-sped-seal.jpg"
            alt="ACE-SPED"
            className="h-16 w-16 object-contain"
          />
          <img
            src="/documents/letter-assets/afd.jpg"
            alt="AFD"
            className="h-10 w-28 object-contain"
          />
        </div>

        <div className="mb-3 border-b-2 border-emerald-800 pb-3 text-center">
          <p className="text-[13px] font-bold uppercase leading-tight text-emerald-900">
            Africa Centre of Excellence for Sustainable
            <br />
            Power and Energy Development
          </p>
          <p className="mt-1 text-[12px] font-bold uppercase text-emerald-900">
            University of Nigeria, Nsukka
          </p>
          <p className="text-[11px] uppercase tracking-wide text-gray-700">
            Office of the Director
          </p>
        </div>

        <div className="mb-4 flex flex-wrap items-start justify-between gap-2 text-[12px]">
          <p>
            <span className="font-bold">Ref:</span> <Highlight>{data.refNumber}</Highlight>
          </p>
          <p>
            <span className="font-bold">Date:</span> <Highlight>{data.letterDate}</Highlight>
          </p>
        </div>

        <div className="mb-5 space-y-0.5 text-[11px] text-gray-600">
          <p>Tel: (+234) 812 586 4681 | (+81) 90 2700 4888</p>
          <p>Website: www.acespedunn.edu.ng | Email: acesped@unn.edu.ng</p>
        </div>

        <p className="mb-4 text-[15px] font-bold text-emerald-900">
          Congratulations! <Highlight>{data.studentName}</Highlight>
        </p>

        <h2 className="mb-4 text-center text-[14px] font-bold uppercase tracking-wide">
          Offer of Provisional Postgraduate Admission
        </h2>

        <p className="mb-3 text-[13px] leading-relaxed">
          We are pleased to inform you that your application for admission has been{' '}
          <span className="font-bold">APPROVED</span> for the program:
        </p>

        <p className="mb-3 text-[13px]">
          <Highlight>{data.programChoice}</Highlight>
        </p>

        <ul className="mb-5 space-y-1 text-[13px]">
          <li>
            - Session: <Highlight>{data.admissionSession}</Highlight>
          </li>
          <li>
            - Application Number: <Highlight>{data.applicationNumber}</Highlight>
          </li>
        </ul>

        <p className="mb-2 text-[13px] font-bold uppercase text-red-800">
          Important: Acceptance Fee Payment
        </p>
        <p className="mb-2 text-[13px] leading-relaxed">
          To proceed with your admission, you are required to pay an acceptance fee.
        </p>
        <p className="mb-5 text-[13px] leading-relaxed">
          Your student account has been successfully created. You can now access the student
          portal to process your acceptance payment, update your temporal password, view your
          profile and register courses.
        </p>

        <p className="mb-2 text-[13px] font-bold">Login Details:</p>
        <ul className="mb-6 space-y-1.5 text-[13px]">
          <li>
            - Portal Link: <Highlight>{data.portalLink}</Highlight>
          </li>
          <li>
            - Matric Number: <Highlight>{data.matricNumber}</Highlight>
          </li>
          <li>
            - Temporal Password:{' '}
            <Highlight>
              {data.temporalPassword || '(already issued — use password reset if needed)'}
            </Highlight>
          </li>
        </ul>

        <p className="mb-1 text-[13px] italic">Best regards,</p>
        <p className="mb-6 text-[13px]">ACE-SPED Admissions Office</p>

        <p className="mb-2 text-[13px]">Yours sincerely,</p>
        <img
          src="/documents/letter-assets/signature.jpg"
          alt="Director signature"
          className="mb-2 h-14 w-auto object-contain"
        />
        <p className="text-[13px] font-bold">Engr. Prof. E. C. Ejiogu,</p>
        <p className="text-[13px]">Director,</p>
        <p className="text-[12px]">
          Africa Centre of Excellence for Sustainable Power and Energy Development
        </p>
        <p className="text-[12px]">University of Nigeria, Nsukka.</p>

        <div className="mt-10 border-t border-emerald-800 pt-3 text-[11px] text-gray-600">
          <p className="font-semibold text-gray-800">
            Africa Centre of Excellence for Sustainable Power and Energy Development (ACE-SPED)
          </p>
          <p>
            University of Nigeria, Nsukka • www.acespedunn.edu.ng • acesped@unn.edu.ng
          </p>
        </div>
      </div>
    </div>
  );
}
