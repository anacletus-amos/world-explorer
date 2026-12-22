import LoginForm from "@/components/admin/LoginForm.js";

export const metadata = { title: "Admin Sign-in", robots: { index: false, follow: false } };

export default async function AdminLoginPage({ searchParams }) {
  const sp = await searchParams;
  const nextPath = typeof sp.next === "string" ? sp.next : "";
  return <LoginForm nextPath={nextPath} />;
}
