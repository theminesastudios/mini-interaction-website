import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { CommandsEditor } from "./editor";

export default async function CommandsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  const { id } = await params;
  return <CommandsEditor botId={id} />;
}
