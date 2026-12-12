import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { EnvManager } from "./manager";

export default async function EnvPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  const { id } = await params;
  return <EnvManager botId={id} />;
}
