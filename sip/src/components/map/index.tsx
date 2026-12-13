"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

export const SchoolMap = dynamic(() => import("./SchoolMap"), { ssr: false, loading: () => <Skeleton className="h-96 w-full" /> });
