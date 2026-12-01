import { redirect } from 'next/navigation';

/** The analytics panels moved onto the Home page (/3d-cv/home). Old links and bookmarks still land there. */
export default function AnalyticsRedirect() {
  redirect('/3d-cv/home');
}
