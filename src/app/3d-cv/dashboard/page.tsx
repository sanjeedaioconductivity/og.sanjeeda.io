import { redirect } from 'next/navigation';

/** The dashboard is now the Home page (/3d-cv/home). Old links and bookmarks still land there. */
export default function DashboardRedirect() {
  redirect('/3d-cv/home');
}
