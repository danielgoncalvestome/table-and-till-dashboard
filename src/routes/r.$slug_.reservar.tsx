import { createFileRoute } from "@tanstack/react-router";
import { BookingFlow } from "@/components/menu/BookingFlow";

export const Route = createFileRoute("/r/$slug_/reservar")({
  head: () => ({ meta: [{ title: "Reservas online — Crumb" }, { name: "description", content: "Faça a sua reserva online em poucos passos." }, { property: "og:title", content: "Reservas online — Crumb" }, { property: "og:description", content: "Faça a sua reserva online em poucos passos." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Book,
});

function Book() {
  const { slug } = Route.useParams();
  return <BookingFlow slug={slug} onClose={() => { window.location.href = `/r/${slug}`; }} />;
}
