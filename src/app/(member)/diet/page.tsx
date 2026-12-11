"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function DietRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/?tab=diet");
  }, [router]);
  return null;
}
