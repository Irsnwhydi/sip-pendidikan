import { siteConfig } from "@/config/site";

export function Footer() {
  return (
    <footer className="no-print border-t border-white/70 bg-white/85 px-4 py-4 text-xs text-neutral-700 sm:px-6">
      <p>
        {siteConfig.name} · {siteConfig.agency} · © {new Date().getFullYear()}
      </p>
    </footer>
  );
}
