import { redirect } from "next/navigation";
import { getOwnedBot } from "@/lib/bots";
import { getSessionUser } from "@/lib/session";
import { SettingsForm } from "./form";

export default async function SettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  const { id } = await params;
  const { bot } = await getOwnedBot(user.userId, id);
  if (!bot) redirect("/");
  return <SettingsForm botId={id} initialName={bot.name} />;
}
