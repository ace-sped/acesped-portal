import fs from 'fs';

const admin = fs.readFileSync('app/admin/news/fees-settings/page.tsx', 'utf8');

function adapt(layoutImport, layoutName, exportName) {
  return admin
    .replace(
      "import AdminLayout from '../../components/AdminLayout';",
      layoutImport
    )
    .replaceAll('AdminLayout', layoutName)
    .replace(
      'export default function AdminFeesSettingsPage()',
      `export default function ${exportName}()`
    );
}

fs.writeFileSync(
  'app/center-leader/news/fees-settings/page.tsx',
  adapt(
    "import CenterLeaderLayout from '../../components/CenterLeaderLayout';",
    'CenterLeaderLayout',
    'CenterLeaderFeesSettingsPage'
  )
);

// Deputy uses ManageFeesScreen component export — update in place with targeted patches instead.
console.log('Synced center-leader fees-settings page from admin');
