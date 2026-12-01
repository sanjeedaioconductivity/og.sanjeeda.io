import {
  BookOpen,
  Wrench,
  Sparkles,
  GraduationCap,
  Award,
  Presentation,
  FolderKanban,
  Briefcase,
  Globe,
  type LucideIcon,
} from 'lucide-react';
import type { DimensionId } from '../../_lib/dimensions';

/*
 * Each dimension's icon and tile colour. Kept in its own small file, with no React
 * imports, so the ribbon (inside AppShell) can use it without an import loop through
 * DimensionFrame, which itself uses AppShell.
 */
/** Same icons and axis colours as the 3D chart. */
export const DIMENSION_LOOK: Record<DimensionId, { icon: LucideIcon; tile: string }> = {
  knowledge: { icon: BookOpen, tile: 'bg-blue-900' },
  skills: { icon: Wrench, tile: 'bg-blue-900' },
  attributes: { icon: Sparkles, tile: 'bg-blue-900' },
  education: { icon: GraduationCap, tile: 'bg-red-600' },
  certifications: { icon: Award, tile: 'bg-red-600' },
  trainings: { icon: Presentation, tile: 'bg-red-600' },
  projects: { icon: FolderKanban, tile: 'bg-teal-600' },
  experience: { icon: Briefcase, tile: 'bg-teal-600' },
  exposure: { icon: Globe, tile: 'bg-teal-600' },
};
