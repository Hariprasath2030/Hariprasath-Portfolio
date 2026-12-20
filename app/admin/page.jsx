import { redirect } from "next/navigation";
import Link from "next/link";
import PortfolioEditor from "../components/admin/PortfolioEditor";
import { getAdminSession } from "../../lib/admin-auth";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function AdminSetupNotice() {
  return (
    <main className="admin-auth-page">
      <section className="admin-auth-card">
        <p className="admin-eyebrow">ADMIN SETUP REQUIRED</p>
        <h1>Connect the portfolio services</h1>
        <p className="admin-auth-description">
          Add Neon database and object storage settings, set the owner email, password,
          and session secret, then apply the SQL schema and seed the starter content.
        </p>
        <Link className="button button-primary admin-submit" href="/admin/login">Continue to admin sign in</Link>
        <Link className="admin-back-link" href="/">Back to portfolio</Link>
      </section>
    </main>
  );
}

export default async function AdminPage() {
  let session;
  try {
    session = await getAdminSession();
  } catch {
    return <AdminSetupNotice />;
  }

  if (!session.configured) return <AdminSetupNotice />;
  if (!session.isAdmin) redirect("/admin/login");
  return <PortfolioEditor email={session.user.email} />;
}
