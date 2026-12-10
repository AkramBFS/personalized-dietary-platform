import { redirect } from "next/navigation";

export default function LegacyTosRedirect() {
  redirect("/terms");
}
