import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth";
import { ActionForm } from "../_components/ui";
import { login } from "./actions";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  if (await getAdmin()) redirect("/admin");

  return (
    <main className="flex min-h-dvh items-center justify-center bg-cream px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-7 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.png" alt="T&B Liquid Gold" className="mx-auto size-24" />
          <h1 className="mt-5 text-4xl">Welcome back</h1>
          <p className="mt-2 text-muted">Sign in to look after your shop.</p>
        </div>
        <div className="card p-6 shadow-soft">
          <ActionForm action={login} submitLabel="Sign in" submitClass="btn btn-primary btn-lg w-full">
            <input type="hidden" name="next" value={next ?? ""} />
            <div className="space-y-4">
              <div>
                <label className="label" htmlFor="email">Email</label>
                <input id="email" name="email" type="email" autoComplete="username" required autoFocus className="field" />
              </div>
              <div>
                <label className="label" htmlFor="password">Password</label>
                <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
              </div>
            </div>
          </ActionForm>
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          <a href="/" className="underline underline-offset-4 hover:text-burgundy">Back to the shop</a>
        </p>
      </div>
    </main>
  );
}
