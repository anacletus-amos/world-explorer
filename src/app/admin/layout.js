export default function AdminLayout({ children }) {
  // Authentication is enforced in the dashboard page and in every /api/v1/admin
  // route, so the login page (also under /admin) stays reachable.
  return <>{children}</>;
}
