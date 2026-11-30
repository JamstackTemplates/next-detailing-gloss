import type { Metadata } from 'next';
import { absoluteUrl, asset } from './paths';
import { site, socialImage } from './site';

export function pageMetadata(path: string, title: string, description: string): Metadata {
  const canonical = absoluteUrl(path);
  const image = site.url ? `${site.url}${socialImage}` : asset(socialImage);
  return {
    title, description,
    alternates: { canonical },
    openGraph: {
      type: 'website', siteName: site.name, title, description, url: canonical,
      images: [{ url: image, width: 2000, height: 1493, alt: 'A taped bonnet shows the difference between swirled and polished paint.' }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
