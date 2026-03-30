import { Facebook, GraduationCap, Menu, ShieldCheck, Twitter } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { UserMenu } from "@/components/layout/user-menu";
import { UserMenuIdentity } from "@/components/layout/user-menu-identity";
import { SignOutButton } from "@/features/auth/components/sign-out-button";
import { getSession } from "@/features/auth/server/utils";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-[var(--admin-surface)] text-[var(--admin-text-main)]">
      <header className="fixed inset-x-0 top-0 z-20 border-b border-[var(--admin-border)] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-20 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--admin-primary)] text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="text-sm font-extrabold tracking-tight text-[var(--admin-primary)] md:text-base">
              LMS ACADEMY
            </span>
          </Link>

          <Suspense fallback={<HeaderAuthActionsFallback />}>
            <HeaderAuthActions />
          </Suspense>
        </div>
      </header>

      {children}

      <footer className="bg-[var(--admin-primary)] py-10 text-white">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div>
            <div className="mb-3 flex items-center gap-2 text-lg font-bold">
              <GraduationCap className="h-5 w-5" />
              LMS Academy
            </div>
            <p className="max-w-xs text-sm text-white/85">
              Empowering students worldwide with structured education and expert instruction.
            </p>
          </div>
          <div>
            <h3 className="mb-3 text-xs font-semibold tracking-wide text-white/70 uppercase">
              Academics
            </h3>
            <p className="text-sm font-semibold">Classes</p>
          </div>
          <div>
            <h3 className="mb-3 text-xs font-semibold tracking-wide text-white/70 uppercase">
              Legal
            </h3>
            <ul className="space-y-2 text-sm">
              <li>Privacy Policy</li>
              <li>Terms of Use</li>
              <li>Cookie Policy</li>
            </ul>
          </div>
        </div>
        <div className="mx-auto mt-8 flex w-full max-w-7xl items-center justify-between border-t border-white/20 px-4 pt-4 text-xs text-white/80 sm:px-6 lg:px-8">
          <p>© 2024 LMS Academy. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <Facebook className="h-4 w-4" />
            <Twitter className="h-4 w-4" />
          </div>
        </div>
      </footer>
    </div>
  );
}

async function HeaderAuthActions() {
  const session = await getSession();
  const isAuthenticated = Boolean(session);

  return (
    <div className="flex items-center gap-3">
      {isAuthenticated ? (
        <div className="hidden md:block">
          <UserMenu>
            <Suspense
              fallback={
                <>
                  <div className="hidden h-9 w-36 rounded-lg bg-[var(--admin-border)]/70 lg:block" />
                  <div className="h-9 w-9 rounded-full bg-[var(--admin-border)]" />
                </>
              }
            >
              <UserMenuIdentity />
            </Suspense>
          </UserMenu>
        </div>
      ) : (
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/sign-in"
            className="text-base font-medium text-[var(--admin-text-muted)] transition-colors hover:text-[var(--admin-primary)]"
          >
            Sign In
          </Link>
          <Link
            href="/sign-up"
            className="inline-flex h-10 items-center justify-center rounded-full border border-[var(--admin-primary)] px-6 text-base font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-primary)] hover:text-white"
          >
            Sign Up
          </Link>
        </div>
      )}

      <details className="group relative md:hidden">
        <summary className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-main)] transition-colors hover:bg-black/5">
          <Menu className="h-5 w-5" />
        </summary>
        <div className="absolute top-12 right-0 z-40 w-44 rounded-xl border border-[var(--admin-border)] bg-white p-2 shadow-lg">
          {isAuthenticated ? (
            <SignOutButton
              variant="ghost"
              className="w-full justify-start text-red-600 hover:bg-red-50 hover:text-red-700"
            />
          ) : (
            <div className="flex flex-col gap-1">
              <Link
                href="/sign-in"
                className="rounded-lg px-3 py-2 text-sm font-medium text-[var(--admin-text-main)] transition-colors hover:bg-black/5"
              >
                Sign In
              </Link>
              <Link
                href="/sign-up"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-[var(--admin-primary)] transition-colors hover:bg-[var(--admin-primary)]/10"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}

function HeaderAuthActionsFallback() {
  return (
    <div className="flex items-center gap-3">
      <div className="hidden items-center gap-2 md:flex">
        <div className="hidden h-9 w-36 rounded-lg bg-[var(--admin-border)]/70 lg:block" />
        <div className="h-9 w-9 rounded-full bg-[var(--admin-border)]" />
      </div>
      <div className="h-10 w-10 rounded-lg border border-[var(--admin-border)] md:hidden" />
    </div>
  );
}
