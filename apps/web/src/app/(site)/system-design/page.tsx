import { CategoryPage, categoryMetadata } from '@/components/catalog/category-page';
import { ArchitectureExplorer } from '@/features/architecture/architecture-explorer';
import { LabInvite } from '@/features/lab/components/lab-invite';

export const metadata = categoryMetadata('system-design');

export default function Page() {
  return (
    <CategoryPage
      slug="system-design"
      interactive={
        <>
          <ArchitectureExplorer />
          <LabInvite />
        </>
      }
    />
  );
}
