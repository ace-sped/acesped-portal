import fs from 'fs';

const admin = fs.readFileSync('app/admin/news/fees-settings/page.tsx', 'utf8');

// Extract body inside AdminLayout ... /AdminLayout from the default export return.
const start = admin.indexOf('export default function AdminFeesSettingsPage()');
if (start < 0) throw new Error('admin export not found');

const header = `'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import DeputyCenterLeaderLayout from '../components/DeputyCenterLeaderLayout';
`;

const typesStart = admin.indexOf("import {\n  feeProgramChoiceLabel");
const typesEnd = admin.indexOf('export default function AdminFeesSettingsPage()');
const shared = admin.slice(typesStart, typesEnd);

let component = admin.slice(typesEnd);
component = component
  .replace(
    'export default function AdminFeesSettingsPage() {',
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
  )
  .replace(
    'const [filterFeeType, setFilterFeeType] = useState(\'ALL\');',
    "const [filterFeeType, setFilterFeeType] = useState<string>(initialFeeType);"
  )
  .replace(
    'const [form, setForm] = useState<FeeForm>(EMPTY_FORM);',
    `const [form, setForm] = useState<FeeForm>({
    ...EMPTY_FORM,
    feeType: initialFeeType === 'ALL' ? 'ACCEPTANCE' : initialFeeType,
  });
  const lockFeeType = initialFeeType !== 'ALL';`
  )
  .replace(
    `      feeType: filterFeeType !== 'ALL' ? (filterFeeType as FeeType) : EMPTY_FORM.feeType,`,
    `      feeType: lockFeeType ? (initialFeeType as FeeType) : filterFeeType !== 'ALL' ? (filterFeeType as FeeType) : EMPTY_FORM.feeType,`
  )
  .replace(
    `  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 4000);
  };`,
    ''
  )
  .replace(
    `      showMessage('error', error instanceof Error ? error.message : 'Failed to load fees');`,
    `      toast.error(error instanceof Error ? error.message : 'Failed to load fees');`
  )
  .replace(`showMessage('error', 'Enter a valid amount');`, `toast.error('Enter a valid amount');`)
  .replace(
    `showMessage('success', editingId ? 'Fee updated' : 'Fee created');`,
    `toast.success(editingId ? 'Fee updated' : 'Fee created');`
  )
  .replace(`showMessage('success', 'Fee deleted');`, `toast.success('Fee deleted');`)
  .replace(
    `showMessage('error', error instanceof Error ? error.message : 'Failed to delete fee');`,
    `toast.error(error instanceof Error ? error.message : 'Failed to delete fee');`
  )
  .replace(
    `    <AdminLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Fees Settings</h1>
            <p className="mt-1 text-sm text-gray-500">
              Configure acceptance, school, application, and other fees charged to students
            </p>
          </div>`,
    `    <>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
            <p className="mt-1 text-sm text-gray-500">{description}</p>
          </div>`
  )
  .replace(
    `{message ? (
          <div
            className={\`flex items-center rounded-xl px-4 py-3 text-sm \${
              message.type === 'success'
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-rose-50 text-rose-800'
            }\`}
          >
            {message.type === 'success' ? (
              <Check className="mr-2 h-5 w-5 shrink-0" />
            ) : (
              <AlertCircle className="mr-2 h-5 w-5 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
        ) : null}

        `,
    ''
  )
  .replace(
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
  )
  .replace(
    `            value={filterFeeType}
            onChange={(event) => setFilterFeeType(event.target.value)}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
          >`,
    `            value={filterFeeType}
            onChange={(event) => setFilterFeeType(event.target.value)}
            disabled={lockFeeType}
            className="h-11 rounded-lg border border-[#cfe8d8] bg-white px-3 text-sm outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 disabled:bg-gray-50 disabled:text-gray-500"
          >`
  )
  .replace('    </AdminLayout>\n  );\n}', `    </>
  );
}

export default function ManageFeesPage() {
  return (
    <DeputyCenterLeaderLayout>
      <ManageFeesScreen />
    </DeputyCenterLeaderLayout>
  );
}
`);

const out = header + shared + component;
fs.writeFileSync('app/deputy-center-leader/manage-fees/page.tsx', out);
console.log('Wrote deputy manage-fees page');
