import { connection } from "next/server";
import { Card } from "@/components/ui/card";

export const instant = false;

export default async function AdminPage() {
  await connection();

  return (
    <section>
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#B8F36B]">Administration</p>
      <h1 className="editorial-heading mt-3 text-[clamp(2.2rem,5vw,4rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-[#F4F7FC]">
        Admin <span className="editorial-script text-[#B8F36B]">overview.</span>
      </h1>
      <Card className="mt-8 max-w-3xl border-white/10 p-6 sm:p-8">
        <p className="max-w-2xl text-sm leading-7 text-[#B8C4D9]">Manage published products, categories, and private resource files.</p>
      </Card>
    </section>
  );
}
