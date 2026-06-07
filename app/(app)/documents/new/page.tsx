import { redirect } from "next/navigation";
import { createDocument } from "../actions";
import { DOC_TYPES, type DocType } from "@/lib/constants";

export default async function NewDocumentPage({
  searchParams,
}: {
  searchParams: Promise<{ job?: string; type?: string }>;
}) {
  const { job, type } = await searchParams;
  if (!job || !DOC_TYPES.includes(type as DocType)) redirect("/jobs");
  await createDocument(job, type as DocType); // redirects to /documents/[id]
  return null;
}
