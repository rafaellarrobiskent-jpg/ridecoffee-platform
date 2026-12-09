import Link from "next/link";
import { KeyRound } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-7xl items-center justify-center px-4 py-10 sm:px-6 lg:px-8">
      <Card className="mx-auto w-full max-w-md">
        <CardContent className="space-y-6 p-6 sm:p-8">
          <div className="space-y-2 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <KeyRound className="h-5 w-5" />
            </div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              Reset your password
            </h1>
            <p className="text-sm text-muted">
              Enter your email address and we will send a password recovery link.
            </p>
          </div>

          <ForgotPasswordForm />

          <p className="text-center text-xs text-muted">
            Remembered it?{" "}
            <Link href="/login" className="font-semibold text-accent hover:underline">
              Return to sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
