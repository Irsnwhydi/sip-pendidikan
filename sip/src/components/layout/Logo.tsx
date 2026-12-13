import Image from "next/image";
import { cn } from "@/lib/utils";

/** Logo resmi Kota Pontianak (public/logo.png). Ukuran = tinggi dalam piksel. */
export function Logo({ className, size = 40 }: { className?: string; size?: number }) {
  return (
    <Image src="/logo.png" alt="Logo Kota Pontianak" width={Math.round(size * 1.063)} height={size} priority unoptimized className={cn("shrink-0 object-contain", className)} style={{ height: size, width: "auto" }} />
  );
}
