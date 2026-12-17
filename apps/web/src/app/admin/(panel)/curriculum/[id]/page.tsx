import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { AdminCurriculumModule, CurriculumArticleOption } from '@backendmasters/shared';
import { loadAdmin, loadAdminOptional } from '@/features/admin/api';
import { CurriculumEditor } from '@/features/admin/components/curriculum-editor';
import { uuidSchema } from '@/features/admin/schemas';

export const metadata: Metadata = { title: 'Edit module' };

export const instant = false;

export default async function EditCurriculumModulePage({
  params,
}: PageProps<'/admin/curriculum/[id]'>) {
  const { id } = await params;
  if (!uuidSchema.safeParse(id).success) notFound();

  const [unit, articles] = await Promise.all([
    loadAdminOptional<AdminCurriculumModule>(`/admin/curriculum/modules/${id}`),
    loadAdmin<CurriculumArticleOption[]>('/admin/curriculum/articles'),
  ]);
  if (!unit) notFound();

  return <CurriculumEditor key={unit.id} module={unit} articles={articles} />;
}
