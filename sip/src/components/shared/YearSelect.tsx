"use client";

import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { useYears } from "@/hooks/use-education-data";

export function YearSelect({ value, onChange, label = "Tahun ajaran", id = "tahun-ajaran" }: { value: string; onChange: (v: string) => void; label?: string; id?: string }) {
  const years = useYears();
  const options = years.includes(value) ? years : [...years, value];
  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={id} className="whitespace-nowrap text-muted-foreground">{label}</Label>
      <NativeSelect id={id} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-36">
        {options.map((t) => <option key={t} value={t}>{t}</option>)}
      </NativeSelect>
    </div>
  );
}
