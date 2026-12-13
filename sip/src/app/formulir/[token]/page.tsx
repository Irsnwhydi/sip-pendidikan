import type { Metadata } from "next";
import { PublicForm } from "@/components/modules/pendataan/PublicForm";

export const metadata: Metadata = { title: "Formulir Pendataan Sekolah", robots: { index: false, follow: false } };

export default async function FormulirPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <PublicForm token={token} />;
}
