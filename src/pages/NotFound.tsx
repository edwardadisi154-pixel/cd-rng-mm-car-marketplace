import { ButtonLink, Empty } from "../components/ui";
import { Container } from "../components/Layout";

export default function NotFound({ what = "page" }: { what?: string }) {
  return (
    <Container>
      <Empty title={`We couldn't find that ${what}`}>
        <p>It may have been sold or removed.</p>
        <ButtonLink to="/" variant="outline" className="mt-4">Back to the home page</ButtonLink>
      </Empty>
    </Container>
  );
}
