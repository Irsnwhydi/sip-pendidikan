/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  // Impor ikon/grafik per bagian saja agar bundel lebih kecil.
  experimental: { optimizePackageImports: ["lucide-react", "recharts", "date-fns"] },
  // pg memakai modul native Node; jangan dibundel.
  serverExternalPackages: ["pg"],
  // Aset statis (foto latar, logo) disimpan di cache browser agar halaman berikutnya terbuka cepat.
  async headers() {
    return [{ source: "/:file(bg-kantor.webp|bg-kantor-sm.webp|logo.png)", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] }];
  },
};
export default nextConfig;
