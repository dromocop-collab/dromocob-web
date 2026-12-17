"use client";

import { usePathname } from "next/navigation";
import YankareChat from "@/components/YankareChat/YankareChat";
import FloatingButtons from "@/components/FloatingButtons";
import OpeningPopup from "@/components/OpeningPopup";

export default function PublicFloatingLayer() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/matara")) return null;

  return (
    <>
      <OpeningPopup />
      <FloatingButtons />
      <YankareChat />
    </>
  );
}
