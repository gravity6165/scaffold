const rawBasePath = (process.env.NEXT_PUBLIC_BASE_PATH || '').replace(/\/$/, '');

const nextConfig = {
  output: 'export',
  trailingSlash: true,
  ...(rawBasePath ? { basePath: rawBasePath, assetPrefix: rawBasePath } : {}),
  images: {
    unoptimized: true
  },
  experimental: {
    externalDir: true
  }
};

export default nextConfig;
