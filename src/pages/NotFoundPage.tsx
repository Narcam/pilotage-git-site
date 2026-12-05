import { ComingSoon } from '../components/ui/ComingSoon';
import { PageHeader } from '../components/ui/PageHeader';

export function NotFoundPage() {
  return (
    <div>
      <PageHeader title="Page introuvable" />
      <ComingSoon title="Cette adresse n'existe pas" text="Revenez au portefeuille pour continuer." />
    </div>
  );
}
