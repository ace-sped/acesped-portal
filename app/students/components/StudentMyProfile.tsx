'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building,
  Calendar,
  Camera,
  CheckCircle,
  CreditCard,
  FileText,
  Globe,
  GraduationCap,
  Heart,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
  Users,
  XCircle,
} from 'lucide-react';
import PageLoader from '@/app/components/shared/PageLoader';

type ProfileTab = 'overview' | 'contact' | 'academic' | 'more';

interface StudentProfile {
  id: string;
  matricNumber: string | null;
  status: string;
  personalInfo: {
    email: string;
    firstname: string;
    surname: string;
    middlename: string | null;
    maidenName: string | null;
    nationalId: string | null;
    maritalStatus: string | null;
    dateOfBirth: string;
    gender: string;
    nationality: string;
    phoneNumber: string;
    alternatePhone: string | null;
    address: string;
    homeAddress: string;
    homeTown: string;
    city: string;
    state: string;
    country: string;
    postalCode: string | null;
    religion: string;
    avatar: string | null;
  } | null;
  application: {
    applicationNumber: string | null;
    status: string;
    programType: string;
    programChoice: string;
    admissionSession: string;
    modeOfStudy: string;
    email?: string;
    firstname?: string;
    surname?: string;
    avatar?: string | null;
    previousDegree: string;
    previousInstitution: string;
    previousGraduationYear: string;
    previousGPA: string;
    previousFieldOfStudy: string;
    employmentStatus: string;
    currentEmployer: string | null;
    jobTitle: string | null;
    reasonForPursuing: string;
    researchTitle: string | null;
    researchAbstract: string | null;
    referee1Name: string;
    referee1Email: string;
    referee1Phone: string;
    referee1Institution: string;
    referee2Name: string;
    referee2Email: string;
    referee2Phone: string;
    referee2Institution: string;
    paymentMethod: string;
    paymentReference: string;
    acceptanceFeePaid: boolean;
    acceptancePaidAt: string | null;
  } | null;
  nextOfKin: Array<{
    firstname: string;
    surname: string;
    relationship: string;
    phone: string;
    email: string;
    address: string;
  }>;
  programmes: Array<{
    admissionSession: string;
    modeOfStudy: string;
    status: string;
    program: { title: string; level: string; slug: string };
  }>;
  education: Array<{
    institutionName: string;
    qualification: string;
    fieldOfStudy: string;
  }>;
  employment: Array<{
    employerName: string;
    jobTitle: string | null;
    employmentStatus: string;
  }>;
  medical: {
    hasDisability: boolean;
    disabilityDetails: string | null;
    hasChronicIllness: boolean;
    chronicIllnessDetails: string | null;
    allergies: string | null;
    bloodGroup: string | null;
    genotype: string | null;
  } | null;
}

const TABS: { id: ProfileTab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'contact', label: 'Contact' },
  { id: 'academic', label: 'Academic' },
  { id: 'more', label: 'More' },
];

async function uploadImageToCloudinary(file: File) {
  const sigResponse = await fetch(
    `/api/upload/signature?folder=students/avatars&timestamp=${Math.round(Date.now() / 1000)}`
  );
  const sigData = await sigResponse.json();
  if (!sigData.success) throw new Error(sigData.message || 'Failed to get upload signature');

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sigData.apiKey);
  formData.append('timestamp', String(sigData.timestamp));
  formData.append('signature', sigData.signature);
  formData.append('folder', sigData.folder);

  const uploadResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${sigData.cloudName}/image/upload`,
    { method: 'POST', body: formData }
  );
  const data = await uploadResponse.json();
  if (!uploadResponse.ok) {
    throw new Error(data.error?.message || data.message || 'Upload failed');
  }
  let path = String(data.secure_url || '');
  if (path.includes('res.cloudinary.com')) {
    path = path.replace('/upload/', '/upload/f_auto,q_auto/');
  }
  return path;
}

function statusTone(status: string) {
  const colors: Record<string, string> = {
    ACTIVE: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100',
    PENDING: 'bg-amber-50 text-amber-700 ring-1 ring-amber-100',
    APPROVED: 'bg-sky-50 text-sky-700 ring-1 ring-sky-100',
    REJECTED: 'bg-rose-50 text-rose-700 ring-1 ring-rose-100',
  };
  return colors[status] || 'bg-gray-100 text-gray-700 ring-1 ring-gray-200';
}

function InfoItem({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | null | undefined | boolean;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  const displayValue =
    value === null || value === undefined || value === ''
      ? 'Not provided'
      : typeof value === 'boolean'
        ? value
          ? 'Yes'
          : 'No'
        : value;

  return (
    <div className="flex items-start gap-2">
      {Icon ? <Icon className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" /> : null}
      <div className="min-w-0 flex-1">
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
        <p className="text-sm font-medium break-words text-gray-900 dark:text-white">
          {displayValue}
        </p>
      </div>
    </div>
  );
}

function SectionCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 sm:p-6 dark:border-gray-700 dark:bg-gray-800">
      <h3 className="mb-4 flex items-center gap-2 text-base font-semibold text-gray-900 sm:text-lg dark:text-white">
        <Icon className="h-5 w-5 text-emerald-600" />
        {title}
      </h3>
      {children}
    </div>
  );
}

export default function StudentMyProfile() {
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarOverride, setAvatarOverride] = useState<string | null>(null);

  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await fetch('/api/students/profile');
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch profile');
      }
      setProfile(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load profile');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  const fullName = useMemo(() => {
    if (profile?.personalInfo) {
      const { firstname, middlename, surname } = profile.personalInfo;
      return [firstname, middlename, surname].filter(Boolean).join(' ');
    }
    if (profile?.application) {
      return [profile.application.firstname, profile.application.surname]
        .filter(Boolean)
        .join(' ');
    }
    return 'Student';
  }, [profile]);

  const initials = useMemo(() => {
    const first =
      profile?.personalInfo?.firstname?.[0] || profile?.application?.firstname?.[0] || '';
    const last =
      profile?.personalInfo?.surname?.[0] || profile?.application?.surname?.[0] || '';
    return (first + last).toUpperCase() || 'ST';
  }, [profile]);

  const avatarUrl =
    avatarOverride ||
    profile?.personalInfo?.avatar ||
    profile?.application?.avatar ||
    '';

  const showPanel = (tab: ProfileTab) => activeTab === tab;

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setError('Image must be under 10MB');
      return;
    }

    setAvatarUploading(true);
    setError('');
    try {
      const path = await uploadImageToCloudinary(file);
      const response = await fetch('/api/students/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar: path }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || 'Failed to save profile photo');
      }
      setAvatarOverride(path);
      await fetchProfile();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload photo');
    } finally {
      setAvatarUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[50vh] max-w-[1600px] items-center justify-center">
        <ProfileLoading />
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="mx-auto max-w-[1600px] rounded-xl border border-rose-200 bg-rose-50 p-6 dark:border-rose-900 dark:bg-rose-900/20">
        <ProfileErrorBlock message={error} />
      </div>
    );
  }

  if (!profile) return null;

  const primaryProgramme = profile.programmes[0]?.program;

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5 sm:space-y-6">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold tracking-wide text-emerald-700 uppercase">
            <User className="h-3.5 w-3.5" />
            Student Portal
          </div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl dark:text-white">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-gray-600 sm:text-base dark:text-gray-400">
            Your personal, academic, and enrolment information
          </p>
        </div>

        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-600 to-green-700 p-5 text-white shadow-lg sm:p-8">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <ProfileAvatarBlock
              avatarUrl={avatarUrl}
              initials={initials}
              fullName={fullName}
              uploading={avatarUploading}
              onChange={handleAvatarChange}
            />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <h2 className="text-xl font-bold sm:text-2xl">{fullName}</h2>
              <p className="mt-1 text-sm text-emerald-50">
                {profile.matricNumber ||
                  profile.application?.applicationNumber ||
                  'Registration pending'}
              </p>
              <ProfileMeta
                email={profile.personalInfo?.email || profile.application?.email}
                phone={profile.personalInfo?.phoneNumber}
                programme={primaryProgramme?.title}
              />
              <span
                className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusTone(profile.status)}`}
              >
                {profile.status}
              </span>
            </div>
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-5 sm:space-y-6 lg:col-span-2">
            <ProfileOverview profile={profile} showPanel={showPanel} />
            <ProfileContact profile={profile} showPanel={showPanel} />
            <ProfileAcademic profile={profile} showPanel={showPanel} />
            <ProfileMore profile={profile} showPanel={showPanel} />
          </div>

          <ProfileSidebar
            profile={profile}
            showOnMobile={activeTab === 'overview' || activeTab === 'more'}
          />
        </div>
    </div>
  );
}

function ProfileLoading() {
  return <PageLoader label="Loading profile…" />;
}

function ProfileErrorBlock({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3">
      <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600" />
      <div>
        <h3 className="font-semibold text-rose-900 dark:text-rose-100">
          Error loading profile
        </h3>
        <p className="text-sm text-rose-700 dark:text-rose-300">{message}</p>
      </div>
    </div>
  );
}

function ProfileAvatarBlock({
  avatarUrl,
  initials,
  fullName,
  uploading,
  onChange,
}: {
  avatarUrl: string;
  initials: string;
  fullName: string;
  uploading: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <ProfileCenter>
      <div className="relative h-24 w-24 shrink-0 sm:h-28 sm:w-28">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatarUrl}
            alt={fullName}
            className="h-full w-full rounded-full border-4 border-white/30 object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center rounded-full border-4 border-white/30 bg-white/20 text-2xl font-bold">
            {initials}
          </div>
        )}
        {uploading ? (
          <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
            <PageLoader size="sm" label="" />
          </div>
        ) : null}
        <label
          htmlFor="student-profile-avatar"
          className="absolute right-0 bottom-0 cursor-pointer rounded-full bg-white p-2 text-emerald-700 shadow-md hover:bg-emerald-50"
        >
          <Camera className="h-4 w-4" />
          <input
            id="student-profile-avatar"
            type="file"
            accept="image/*"
            className="hidden"
            disabled={uploading}
            onChange={onChange}
          />
        </label>
      </div>
    </ProfileCenter>
  );
}

function ProfileCenter({ children }: { children: React.ReactNode }) {
  return <div className="flex justify-center sm:justify-start">{children}</div>;
}

function ProfileMeta({
  email,
  phone,
  programme,
}: {
  email?: string;
  phone?: string;
  programme?: string;
}) {
  return (
    <ProfileDiv className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs text-emerald-50 sm:justify-start sm:text-sm">
      {email ? (
        <span className="inline-flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5" />
          {email}
        </span>
      ) : null}
      {phone ? (
        <span className="inline-flex items-center gap-1.5">
          <Phone className="h-3.5 w-3.5" />
          {phone}
        </span>
      ) : null}
      {programme ? (
        <span className="inline-flex items-center gap-1.5">
          <GraduationCap className="h-3.5 w-3.5" />
          {programme}
        </span>
      ) : null}
    </ProfileDiv>
  );
}

function ProfileDiv({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return <div className={className}>{children}</div>;
}

function panelClass(tab: ProfileTab, showPanel: (t: ProfileTab) => boolean) {
  const visible = showPanel(tab);
  return `${visible ? 'block' : 'hidden'} lg:block`;
}

function ProfileOverview({
  profile,
  showPanel,
}: {
  profile: StudentProfile;
  showPanel: (t: ProfileTab) => boolean;
}) {
  if (!profile.personalInfo) return null;
  const p = profile.personalInfo;
  return (
    <div className={panelClass('overview', showPanel)}>
      <SectionCard title="Personal Information" icon={User}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InfoItem label="First Name" value={p.firstname} />
          <InfoItem label="Surname" value={p.surname} />
          <InfoItem label="Middle Name" value={p.middlename} />
          <InfoItem label="Date of Birth" value={p.dateOfBirth} icon={Calendar} />
          <InfoItem label="Gender" value={p.gender} />
          <InfoItem label="Nationality" value={p.nationality} icon={Globe} />
          <InfoItem label="Marital Status" value={p.maritalStatus} />
          <InfoItem label="National ID" value={p.nationalId} icon={CreditCard} />
          <InfoItem label="Religion" value={p.religion} />
        </div>
      </SectionCard>
    </div>
  );
}

function ProfileContact({
  profile,
  showPanel,
}: {
  profile: StudentProfile;
  showPanel: (t: ProfileTab) => boolean;
}) {
  if (!profile.personalInfo) return null;
  const p = profile.personalInfo;
  return (
    <div className={`${panelClass('contact', showPanel)} mt-5 sm:mt-6`}>
      <SectionCard title="Contact Information" icon={Phone}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InfoItem label="Email" value={p.email} icon={Mail} />
          <InfoItem label="Phone" value={p.phoneNumber} icon={Phone} />
          <InfoItem label="Alternate Phone" value={p.alternatePhone} icon={Phone} />
          <InfoItem label="City" value={p.city} icon={MapPin} />
          <InfoItem label="State" value={p.state} icon={MapPin} />
          <InfoItem label="Country" value={p.country} icon={Globe} />
          <div className="sm:col-span-2">
            <InfoItem label="Home Address" value={p.homeAddress} icon={MapPin} />
          </div>
          <div className="sm:col-span-2">
            <InfoItem label="Current Address" value={p.address} icon={MapPin} />
          </div>
        </div>
      </SectionCard>
    </div>
  );
}

function ProfileAcademic({
  profile,
  showPanel,
}: {
  profile: StudentProfile;
  showPanel: (t: ProfileTab) => boolean;
}) {
  const app = profile.application;
  if (!app) return null;
  return (
    <div className={`${panelClass('academic', showPanel)} mt-5 space-y-5 sm:mt-6 sm:space-y-6`}>
      <SectionCard title="Application Details" icon={FileText}>
        <ProfileDiv className="space-y-3">
          <ProfileDiv className="flex flex-col justify-between gap-2 rounded-lg bg-emerald-50 px-4 py-3 sm:flex-row sm:items-center dark:bg-emerald-900/10">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Application Number
            </span>
            <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
              {app.applicationNumber || '—'}
            </span>
          </ProfileDiv>
          <ProfileDiv className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoItem label="Program Type" value={app.programType} icon={GraduationCap} />
            <InfoItem label="Program Choice" value={app.programChoice} />
            <InfoItem label="Session" value={app.admissionSession} />
            <InfoItem label="Mode of Study" value={app.modeOfStudy} />
            <InfoItem
              label="Acceptance Fee"
              value={app.acceptanceFeePaid ? 'Paid' : 'Not Paid'}
              icon={app.acceptanceFeePaid ? CheckCircle : XCircle}
            />
            <InfoItem label="Payment Method" value={app.paymentMethod} />
          </ProfileDiv>
        </ProfileDiv>
      </SectionCard>

      <SectionCard title="Educational Background" icon={GraduationCap}>
        <ProfileDiv className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InfoItem label="Previous Degree" value={app.previousDegree} />
          <InfoItem label="Field of Study" value={app.previousFieldOfStudy} />
          <InfoItem label="Institution" value={app.previousInstitution} icon={Building} />
          <InfoItem label="Graduation Year" value={app.previousGraduationYear} />
          <InfoItem label="GPA / Grade" value={app.previousGPA} />
        </ProfileDiv>
      </SectionCard>

      <SectionCard title="Employment" icon={Briefcase}>
        <ProfileDiv className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <InfoItem label="Status" value={app.employmentStatus} />
          <InfoItem label="Employer" value={app.currentEmployer} icon={Building} />
          <InfoItem label="Job Title" value={app.jobTitle} />
          <div className="sm:col-span-2">
            <InfoItem label="Reason for Pursuing" value={app.reasonForPursuing} />
          </div>
        </ProfileDiv>
      </SectionCard>

      {app.researchTitle ? (
        <SectionCard title="Research Proposal" icon={FileText}>
          <ProfileDiv className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-gray-500">Title</p>
              <p className="font-medium text-gray-900 dark:text-white">{app.researchTitle}</p>
            </div>
            {app.researchAbstract ? (
              <div>
                <p className="text-xs text-gray-500">Abstract</p>
                <p className="leading-relaxed text-gray-700 dark:text-gray-300">
                  {app.researchAbstract}
                </p>
              </div>
            ) : null}
          </ProfileDiv>
        </SectionCard>
      ) : null}
    </div>
  );
}

function ProfileMore({
  profile,
  showPanel,
}: {
  profile: StudentProfile;
  showPanel: (t: ProfileTab) => boolean;
}) {
  const app = profile.application;
  return (
    <ProfileDiv className={`${panelClass('more', showPanel)} mt-5 space-y-5 sm:mt-6 sm:space-y-6`}>
      {app ? (
        <SectionCard title="Referees" icon={Users}>
          <ProfileDiv className="space-y-4">
            {[
              {
                title: 'Referee 1',
                name: app.referee1Name,
                institution: app.referee1Institution,
                email: app.referee1Email,
                phone: app.referee1Phone,
              },
              {
                title: 'Referee 2',
                name: app.referee2Name,
                institution: app.referee2Institution,
                email: app.referee2Email,
                phone: app.referee2Phone,
              },
            ].map((ref) => (
              <div
                key={ref.title}
                className="rounded-lg bg-gray-50 p-4 dark:bg-gray-900/40"
              >
                <p className="mb-3 font-semibold text-gray-900 dark:text-white">{ref.title}</p>
                <ProfileDiv className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InfoItem label="Name" value={ref.name} />
                  <InfoItem label="Institution" value={ref.institution} />
                  <InfoItem label="Email" value={ref.email} icon={Mail} />
                  <InfoItem label="Phone" value={ref.phone} icon={Phone} />
                </ProfileDiv>
              </div>
            ))}
          </ProfileDiv>
        </SectionCard>
      ) : null}

      {profile.nextOfKin.length > 0 ? (
        <SectionCard title="Next of Kin" icon={Users}>
          <ProfileDiv className="space-y-3">
            {profile.nextOfKin.map((kin, index) => (
              <ProfileDiv
                key={`${kin.email}-${index}`}
                className="rounded-lg bg-gray-50 p-4 dark:bg-gray-900/40"
              >
                <p className="font-semibold text-gray-900 dark:text-white">
                  {kin.firstname} {kin.surname}
                </p>
                <p className="text-xs text-gray-500">{kin.relationship}</p>
                <ProfileDiv className="mt-2 space-y-1 text-xs text-gray-600">
                  <p className="flex items-center gap-2">
                    <Phone className="h-3 w-3" />
                    {kin.phone}
                  </p>
                  <p className="flex items-center gap-2 break-all">
                    <Mail className="h-3 w-3" />
                    {kin.email}
                  </p>
                </ProfileDiv>
              </ProfileDiv>
            ))}
          </ProfileDiv>
        </SectionCard>
      ) : null}

      {profile.medical ? (
        <SectionCard title="Medical Information" icon={Heart}>
          <ProfileDiv className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <InfoItem label="Blood Group" value={profile.medical.bloodGroup} />
            <InfoItem label="Genotype" value={profile.medical.genotype} />
            <InfoItem label="Allergies" value={profile.medical.allergies} />
            {profile.medical.hasDisability ? (
              <InfoItem label="Disability" value={profile.medical.disabilityDetails} />
            ) : null}
            {profile.medical.hasChronicIllness ? (
              <InfoItem label="Chronic Illness" value={profile.medical.chronicIllnessDetails} />
            ) : null}
          </ProfileDiv>
        </SectionCard>
      ) : null}
    </ProfileDiv>
  );
}

function ProfileSidebar({
  profile,
  showOnMobile,
}: {
  profile: StudentProfile;
  showOnMobile: boolean;
}) {
  return (
    <div className={`space-y-5 ${showOnMobile ? 'block' : 'hidden'} lg:block`}>
        {profile.programmes.length > 0 ? (
          <SectionCard title="Programme Enrollment" icon={GraduationCap}>
            <ProfileDiv className="space-y-3">
              {profile.programmes.map((prog) => (
                <ProfileDiv
                  key={`${prog.program.slug}-${prog.admissionSession}`}
                  className="rounded-lg bg-emerald-50 p-4 dark:bg-emerald-900/10"
                >
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {prog.program.title}
                  </p>
                  <ProfileDiv className="mt-1 space-y-1 text-xs text-gray-600 dark:text-gray-400">
                    <p>
                      Programme Type:{' '}
                      {profile.application?.programType || prog.program.level}
                    </p>
                    <p>Session: {prog.admissionSession}</p>
                    <p>Mode: {prog.modeOfStudy}</p>
                  </ProfileDiv>
                  <span
                    className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusTone(prog.status)}`}
                  >
                    {prog.status}
                  </span>
                </ProfileDiv>
              ))}
            </ProfileDiv>
          </SectionCard>
        ) : null}

        <SectionCard title="Quick Actions" icon={Lock}>
          <ProfileDiv className="space-y-2">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('student:open-change-password'))}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/10"
            >
              Change Password
            </button>
            <a
              href="/students/manage-fees/acceptance-fee"
              className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/10"
            >
              Pay Acceptance Fee
            </a>
          </ProfileDiv>
        </SectionCard>
    </div>
  );
}