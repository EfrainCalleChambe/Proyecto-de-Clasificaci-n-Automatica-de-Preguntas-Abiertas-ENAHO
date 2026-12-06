"use client";

import React from "react";
import { Toaster } from "@/components/ui/sonner";

export default function BodyClient({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <Toaster richColors />
    </>
  );
}
