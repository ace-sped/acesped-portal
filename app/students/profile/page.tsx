import { redirect } from 'next/navigation';

export default function StudentProfileRedirect() {
  redirect('/students/my-profile');
}