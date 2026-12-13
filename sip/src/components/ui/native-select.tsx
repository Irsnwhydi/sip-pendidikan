import * as React from "react";
import { cn } from "@/lib/utils";

const NativeSelect = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...props }, ref) => (
  <select ref={ref} className={cn("flex h-10 w-full rounded-md border border-input bg-card px-3 text-sm aria-[invalid=true]:border-danger disabled:opacity-50", className)} {...props} />
));
NativeSelect.displayName = "NativeSelect";
export { NativeSelect };
