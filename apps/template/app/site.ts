// Vercel sets VERCEL_PROJECT_PRODUCTION_URL, so a deployed site never claims the placeholder address.
const vercelDomain = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (vercelDomain ? `https://${vercelDomain}` : "https://yourname.example.com");
