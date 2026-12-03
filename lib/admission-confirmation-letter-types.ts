export type AdmissionLetterData = {
  applicationId: string;
  email: string;
  studentName: string;
  programType: string;
  programChoice: string;
  admissionSession: string;
  applicationNumber: string;
  matricNumber: string;
  temporalPassword: string | null;
  refNumber: string;
  letterDate: string;
  letterDateIso: string;
  portalLink: string;
  alreadyMigrated: boolean;
  studentId: string | null;
};
