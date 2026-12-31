import Link from "next/link";
import { Header } from "@/components/Header";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="wrap py-24">
        <h1>This page does not exist</h1>
        <p className="mt-4 text-lg">The link may be old, or the product may have been removed.</p>
        <Link href="/shop/" className="btn btn-primary mt-8">Shop products</Link>
      </main>
    </>
  );
}
