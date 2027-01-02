import GeneralizedContentPage, {
  generateContentMetadata,
  generateContentStaticParams,
} from '@/components/content/GeneralizedContentPage';

// Every lesson is built ahead of time; any other slug is a 404, not a page to render and store.
export const dynamicParams = false;

export function generateStaticParams() {
  return generateContentStaticParams('technology');
}

export async function generateMetadata(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  return generateContentMetadata('technology', params.slug);
}

export default async function TechnologyContentPage(props: { params: Promise<{ slug: string }> }) {
  const params = await props.params;
  return <GeneralizedContentPage section="technology" slug={params.slug} />;
}
