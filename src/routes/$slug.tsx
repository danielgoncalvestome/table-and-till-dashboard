import { createFileRoute } from '@tanstack/react-router';
import { PublicMenu } from './r.$slug';
export const Route = createFileRoute('/$slug')({
 head: ({ params }) => ({ meta: [{ title: `Menu — ${params.slug} · Crumb` }, { name: 'description', content: 'Menu digital do espaço na Crumb.' }, { property: 'og:title', content: `Menu — ${params.slug} · Crumb` }, { property: 'og:description', content: 'Veja produtos, preços e alergénios no menu do espaço.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }] }),
 component: ShortMenu,
});
function ShortMenu() { const { slug } = Route.useParams(); return <PublicMenu slug={slug}/>; }
