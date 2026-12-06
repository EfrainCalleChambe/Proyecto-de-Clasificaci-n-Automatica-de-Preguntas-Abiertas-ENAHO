"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);

  return (
    <main className="flex min-h-svh items-center justify-center px-6 text-center">
      <p>
        Abriendo el clasificador…{" "}
        <Link className="underline" href="/dashboard">Ir al dashboard</Link>
      </p>
    </main>
  );
}
