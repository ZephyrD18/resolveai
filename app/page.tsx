import { getChatGPTUser } from "./chatgpt-auth";
import ResolveAIApp from "./resolve-ai-app";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getChatGPTUser();
  const firstName = user?.fullName?.split(" ")[0] || "Issam";

  return <ResolveAIApp firstName={firstName} />;
}
