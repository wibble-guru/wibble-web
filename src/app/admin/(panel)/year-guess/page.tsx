import { redirect } from "next/navigation";

export default function AccuracyPage() {
  redirect("/admin/dashboard?game=year-guess");
}
