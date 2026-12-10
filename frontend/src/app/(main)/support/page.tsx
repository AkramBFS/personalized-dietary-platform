import { redirect } from "next/navigation";

export default function LegacySupportRedirect() {
  redirect("/faq");
}
