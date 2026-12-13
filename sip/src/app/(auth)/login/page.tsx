import type { Metadata } from "next";
import { Logo } from "@/components/layout/Logo";
import { LoginForm } from "@/components/modules/auth/LoginForm";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Masuk" };

/** Form login di tengah halaman; foto Kantor Terpadu menjadi latar penuh. */
export default function LoginPage() {
  return (
    <main data-bg="photo" className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 py-10">
      <section aria-labelledby="judul-login" className="w-full max-w-md rounded-lg border border-white/70 border-t-4 border-t-accent bg-white/[0.98] px-6 py-8 shadow-2xl sm:px-8">
        <div className="flex flex-col items-center gap-3 text-center">
          <Logo size={88} />
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">{siteConfig.city}</p>
            <p className="text-sm text-neutral-700">{siteConfig.agency}</p>
          </div>
          <h1 id="judul-login" className="text-xl font-bold leading-tight">{siteConfig.name}</h1>
          <p className="text-sm text-muted-foreground">Masuk sebagai Admin SIP.</p>
        </div>
        <div className="mt-6">
          <LoginForm />
        </div>
      </section>
      <p className="text-center text-xs text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]">© {new Date().getFullYear()} {siteConfig.agency}</p>
    </main>
  );
}
