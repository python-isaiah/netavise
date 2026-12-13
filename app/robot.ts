// app/robots.ts
import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/demos'],
      disallow: ['/portal', '/admin', '/api'],
    },
    sitemap: 'https://netavise.com/sitemap.xml', // replace with your actual domain
  };
}