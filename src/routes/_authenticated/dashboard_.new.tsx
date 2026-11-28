import { createFileRoute } from '@tanstack/react-router';
import { NewVenueWizard } from '@/components/dash/NewVenueWizard';
export const Route = createFileRoute('/_authenticated/dashboard_/new')({
 head: () => ({ meta: [{ title: 'Novo espaço — Crumb' }, { name: 'description', content: 'Crie o seu espaço, adicione a localização e prepare o primeiro menu na Crumb.' }, { property: 'og:title', content: 'Novo espaço — Crumb' }, { property: 'og:description', content: 'Configure o seu espaço e o primeiro menu na Crumb.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }),
 component: NewVenueWizard,
});
