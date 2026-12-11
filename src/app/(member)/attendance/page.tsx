"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AttendanceRedirect() {
  const router = useRouter();
  useEffect(() => {
    const desk = new URLSearchParams(window.location.search).get("desk");
    router.replace(desk ? `/?desk=${encodeURIComponent(desk)}` : "/?tab=attendance");
  }, [router]);
  return null;
}
