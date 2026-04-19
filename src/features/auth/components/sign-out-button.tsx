"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

import type { VariantProps } from "class-variance-authority";

interface SignOutButtonProps {
  className?: string;
  variant?: VariantProps<typeof buttonVariants>["variant"];
  size?: VariantProps<typeof buttonVariants>["size"];
  label?: string;
  loadingLabel?: string;
}

export function SignOutButton({
  className,
  variant = "destructive",
  size = "default",
  label = "Sign Out",
  loadingLabel = "Signing out...",
}: SignOutButtonProps) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await authClient.signOut({
        fetchOptions: {
          onSuccess: () => {
            toast.success("Signed out successfully.", { id: "auth-status" });
            router.replace("/sign-in");
            router.refresh();
          },
          onError: () => {
            toast.error("Failed to sign out.", { id: "auth-status" });
          },
        },
      });
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <Button
      onClick={handleSignOut}
      variant={variant}
      size={size}
      className={className}
      disabled={isSigningOut}
    >
      {isSigningOut ? loadingLabel : label}
    </Button>
  );
}
