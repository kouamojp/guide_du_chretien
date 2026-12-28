import type { NextConfig } from 'next';

const api = process.env.API_URL ?? 'http://localhost:4000';

const config: NextConfig = {
  transpilePackages: ['@gdc/shared'],
  poweredByHeader: false,
  // Le navigateur ne parle qu'au site : pas de CORS, et le cookie de session reste sur le même domaine.
  rewrites: async () => [{ source: '/api/:path*', destination: `${api}/:path*` }],
};

export default config;
