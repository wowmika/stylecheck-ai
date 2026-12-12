export default {
  devIndicators: false,
  experimental: {cpus: 2},
  webpack(config, {isServer}) {
    if (!isServer) config.resolve.fallback = {...config.resolve.fallback,fs:false,path:false,crypto:false};
    return config;
  },
  poweredByHeader: false,
  serverExternalPackages: ['sharp', 'openai'],
  async headers() {
    return [{ source: '/:path*', headers: [
      {key:'X-Content-Type-Options', value:'nosniff'},
      {key:'Referrer-Policy', value:'no-referrer'},
      {key:'X-Frame-Options', value:'DENY'}
    ]}];
  }
};
