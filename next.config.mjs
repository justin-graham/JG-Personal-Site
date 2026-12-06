// Writing published on GitHub Pages, served under this site's domain at the same path.
// Keep in sync with the matcher in middleware.ts.
const githubPages = [
  'robotics_data_layer',
  'prompt-and-circumstance',
  'numbers-every-roboticist-should-know',
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Going back returns to where the visitor was on the previous page, e.g. their spot in the homepage's lists.
    scrollRestoration: true,
  },
  // GitHub Pages load assets relative to their URL, so they need to keep the trailing slash.
  // middleware.ts adds the slash when it is missing.
  skipTrailingSlashRedirect: true,
  async rewrites() {
    return githubPages.flatMap((page) => [
      // GitHub redirects the bare folder to github.io, so ask for its index.html directly.
      { source: `/${page}/`, destination: `https://justin-graham.github.io/${page}/index.html` },
      { source: `/${page}/:path+`, destination: `https://justin-graham.github.io/${page}/:path+` },
    ]);
  },
};

export default nextConfig;
