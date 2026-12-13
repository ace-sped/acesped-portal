import fs from 'fs';

let s = fs.readFileSync('app/center-leader/news/fees-settings/page.tsx', 'utf8');

s = s.replace(
  "import CenterLeaderLayout from '../../components/CenterLeaderLayout';",
  `import { toast } from 'react-hot-toast';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';`
);

s = s.replace(
  'export default function CenterLeaderFeesSettingsPage() {',
  `type ManageFeesScreenProps = {
  initialFeeType?: FeeType | 'ALL';
  title?: string;
  description?: string;
};

export function ManageFeesScreen({
  initialFeeType = 'ALL',
  title = 'Manage Fees',
  description = 'Set acceptance, school, application, and other fees per programme.',
}: ManageFeesScreenProps) {`
);

s = s.replace(
  "const [filterFeeType, setFilterFeeType] = useState('ALL');",
  'const [filterFeeType, setFilterFeeType] = useState<string>(initialFeeType);'
);

s = s.replace(
  'const [form, setForm] = useState<FeeForm>(EMPTY_FORM);',
  `const [form, setForm] = useState<FeeForm>({
    ...EMPTY_FORM,
    feeType: initialFeeType === 'ALL' ? 'ACCEPTANCE' : initialFeeType,
  });
  const lockFeeType = initialFeeType !== 'ALL';`
);

s = s.replace(
  `      feeType: filterFeeType !== 'ALL' ? (filterFeeType as FeeType) : EMPTY_FORM.feeType,`,
  `      feeType: lockFeeType
        ? (initialFeeType as FeeType)
        : filterFeeType !== 'ALL'
          ? (filterFeeType as FeeType)
          : EMPTY_FORM.feeType,`
);

s = s.replace(
  `            <h1 className="text-3xl font-bold text-gray-900">Fees Settings</h1>
            <p className="mt-1 text-sm text-gray-500">
              Configure acceptance, school, application, and other fees charged to students
            </p>`,
  `<h1 className="text-3xl font-bold text-gray-900">{title}</h1>
            <p className="mt-1 text-sm text-gray-500">{description}</p>`
);

s = s.replace(
  `            value={filterFeeType}
            onChange={(event) => setFilterFeeType(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >`,
  `            value={filterFeeType}
            onChange={(event) => setFilterFeeType(event.target.value)}
            disabled={lockFeeType}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-50 disabled:text-gray-500"
          >`
);

s = s.replace(
  `                    value={form.feeType}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        feeType: event.target.value as FeeType,
                      }))
                    }
                    className={fieldClass}
                  >`,
  `                    value={form.feeType}
                    disabled={lockFeeType}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        feeType: event.target.value as FeeType,
                      }))
                    }
                    className={\`\${fieldClass} disabled:bg-gray-50 disabled:text-gray-500\`}
                  >`
);

const open = s.indexOf('<CenterLeaderLayout>');
const close = s.lastIndexOf('</CenterLeaderLayout>');
if (open < 0 || close < 0) throw new Error('layout tags not found');

s =
  s.slice(0, open) +
  '<>' +
  s.slice(open + '<CenterLeaderLayout>'.length, close) +
  `</>
  );
}

export default function ManageFeesPage() {
  return (
    <DeputyCenterLeaderLayout>
      <ManageFeesScreen />
    </DeputyCenterLeaderLayout>
  );
}
`;

fs.writeFileSync('app/deputy-center-leader/manage-fees/page.tsx', s);
console.log('OK deputy fees page');
