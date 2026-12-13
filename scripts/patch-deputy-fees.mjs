import fs from 'fs';

const path = 'app/deputy-center-leader/manage-fees/page.tsx';
let s = fs.readFileSync(path, 'utf8');

s = s.replace(
  `import {
  FEE_PROGRAM_TYPE_OPTIONS,
  feeProgramTypeLabel,
  normalizeFeeProgramType,
  type FeeProgramType,
} from '@/lib/program-fee-type';`,
  `import {
  feeProgramChoiceLabel,
  feeProgramTypeLabel,
  normalizeFeeProgramChoice,
  normalizeFeeProgramType,
  programTypesMatch,
} from '@/lib/program-fee-type';`
);

s = s.replace(
  `type ProgramFee = {
  id: string;
  programId: string | null;
  feeType: FeeType;
  programType: string;
  label: string | null;
  amount: number;
  currency: string;
  session: string;
  description: string | null;
  isActive: boolean;
  program: (ProgramOption & { isActive?: boolean }) | null;
};

const SESSION_OPTIONS = ['ALL', '2025/2026', '2026/2027', '2027/2028'];

type FeeForm = {
  programId: string;
  feeType: FeeType;
  programType: FeeProgramType;
  label: string;
  amount: string;
  currency: string;
  session: string;
  description: string;
  isActive: boolean;
};`,
  `type ProgramChoiceOption = {
  name: string;
  programId: string | null;
  programTypes: string[];
};

type ProgramFee = {
  id: string;
  programId: string | null;
  feeType: FeeType;
  programType: string;
  programChoice: string;
  label: string | null;
  amount: number;
  currency: string;
  session: string;
  description: string | null;
  isActive: boolean;
  program: (ProgramOption & { isActive?: boolean }) | null;
};

const SESSION_OPTIONS = ['ALL', '2025/2026', '2026/2027', '2027/2028'];

type FeeForm = {
  programChoice: string;
  feeType: FeeType;
  programType: string;
  label: string;
  amount: string;
  currency: string;
  session: string;
  description: string;
  isActive: boolean;
};`
);

s = s.replace(
  `const EMPTY_FORM: FeeForm = {
  programId: '',
  feeType: 'ACCEPTANCE',
  programType: 'ALL',
  label: '',
  amount: '',
  currency: 'NGN',
  session: 'ALL',
  description: '',
  isActive: true,
};`,
  `const EMPTY_FORM: FeeForm = {
  programChoice: 'ALL',
  feeType: 'ACCEPTANCE',
  programType: 'ALL',
  label: '',
  amount: '',
  currency: 'NGN',
  session: 'ALL',
  description: '',
  isActive: true,
};`
);

s = s.replace(
  `  const [fees, setFees] = useState<ProgramFee[]>([]);
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [sessions, setSessions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProgramId, setFilterProgramId] = useState('ALL');
  const [filterFeeType, setFilterFeeType] = useState<string>(initialFeeType);
  const [filterProgramType, setFilterProgramType] = useState('ALL');
  const [filterSession, setFilterSession] = useState('ALL');`,
  `  const [fees, setFees] = useState<ProgramFee[]>([]);
  const [programTypes, setProgramTypes] = useState<string[]>([]);
  const [programChoices, setProgramChoices] = useState<ProgramChoiceOption[]>([]);
  const [sessions, setSessions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProgramChoice, setFilterProgramChoice] = useState('ALL');
  const [filterFeeType, setFilterFeeType] = useState<string>(initialFeeType);
  const [filterProgramType, setFilterProgramType] = useState('ALL');
  const [filterSession, setFilterSession] = useState('ALL');`
);

s = s.replace(
  `      setFees(data.fees || []);
      setPrograms(data.programs || []);
      setSessions(data.sessions || []);`,
  `      setFees(data.fees || []);
      setProgramTypes(data.programTypes || []);
      setProgramChoices(data.programChoices || []);
      setSessions(data.sessions || []);`
);

fs.writeFileSync(path, s);
console.log('patched deputy header/state');
