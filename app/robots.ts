import type { MetadataRoute } from "next";

const SITE_URL = "https://deep-aws-cloud-practitioner.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/exam/", "/topic", "/topic/", "/notes"],
        disallow: ["/results"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
