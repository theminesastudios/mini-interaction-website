import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session";
import { DeploymentsList } from "./list";

export default async function DeploymentsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/signin");
  const { id } = await params;
  return <DeploymentsList botId={id} />;
}
