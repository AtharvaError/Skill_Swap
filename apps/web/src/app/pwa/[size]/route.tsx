import { ImageResponse } from 'next/og';

// PNG app icons for the manifest and iOS home screens, drawn from icon.svg.
const SIZES = ['180', '192', '512'];
export const dynamicParams = false;
export const generateStaticParams = () => SIZES.map((size) => ({ size }));

const LOGO = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fb923c"/><stop offset=".5" stop-color="#d946ef"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs><rect width="64" height="64" fill="url(#g)"/><path d="M36 12 20 36h11l-3 16 16-24H33z" fill="#fff"/></svg>`;

export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element
    <img alt="" width={size} height={size} src={`data:image/svg+xml;base64,${Buffer.from(LOGO).toString('base64')}`} />,
    { width: size, height: size },
  );
}
