import Link from "next/link";
import { AuthCard } from "../components/AuthCard";
import { AlertIcon } from "../components/Icons";

export default function NotFound() {
  return (
    <AuthCard mark={<AlertIcon />} alert>
      <h1 className="auth-title">That page does not exist</h1>
      <p className="auth-text">
        The address may be mistyped, or what it pointed to was removed. Your servers are one click away.
      </p>
      <div className="auth-actions">
        <Link href="/guilds" className="btn btn-primary btn-block">
          Back to your servers
        </Link>
      </div>
    </AuthCard>
  );
}
