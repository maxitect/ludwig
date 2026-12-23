"use client";

import { AuthForm } from "@/components/auth/auth-form";
import { signUp } from "@/lib/actions/auth";
import { SignUpExtras } from "./sign-up-extras";

export function SignUpForm({
  next,
  from,
  token,
  emailChosen = false,
}: {
  next: string;
  from?: string;
  /** From a morning email: whose choice the box shows. */
  token?: string;
  emailChosen?: boolean;
}) {
  return (
    <AuthForm
      action={signUp}
      sentKind="verify"
      next={next}
      hidden={{ ...(from && { from }), ...(token && { token }) }}
      submitLabel="Create account"
      fields={[
        { name: "name", label: "Name", type: "text", autoComplete: "name" },
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        {
          name: "password",
          label: "Password",
          type: "password",
          autoComplete: "new-password",
        },
      ]}
      extras={(values) => <SignUpExtras defaultChecked={values.notifyDigest ?? emailChosen} />}
      links={[{ href: "/sign-in", label: "Already registered? Sign in" }]}
    />
  );
}
