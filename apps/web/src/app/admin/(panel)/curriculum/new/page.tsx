import type { Metadata } from 'next';
import type { AdminCurriculumModule, CurriculumArticleOption } from '@backendmasters/shared';
import { loadAdmin } from '@/features/admin/api';
import { CurriculumEditor } from '@/features/admin/components/curriculum-editor';

export const metadata: Metadata = { title: 'New module' };

export const instant = false;

export default async function NewCurriculumModulePage() {
  const [modules, articles] = await Promise.all([
    loadAdmin<AdminCurriculumModule[]>('/admin/curriculum/modules'),
    loadAdmin<CurriculumArticleOption[]>('/admin/curriculum/articles'),
  ]);
  const nextNumber = Math.min(99, Math.max(0, ...modules.map((module) => module.number)) + 1);

  return <CurriculumEditor module={null} articles={articles} nextNumber={nextNumber} />;
}
