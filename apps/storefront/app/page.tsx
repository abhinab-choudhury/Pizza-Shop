import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChefHat } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Welcome to Cloud Kitchen",
  description: "Welcome to Cloud Kitchen. Log in to get started.",
};

export default function Home() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-background px-6 py-16 text-foreground">
      <div className="flex w-full max-w-xl flex-col items-center gap-8 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-muted text-primary">
          <ChefHat className="size-8" aria-hidden="true" />
        </div>
        <div className="flex flex-col gap-4">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Welcome to Cloud Kitchen
          </h1>
          <p className="text-lg leading-relaxed text-pretty text-muted-foreground">
            Good food starts here. Log in to get started.
          </p>
        </div>
        <Link href="/login" className={buttonVariants({ size: "lg" })}>
          Log in
          <ArrowRight data-icon="inline-end" aria-hidden="true" />
        </Link>
      </div>
    </main>
  );
}
