"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileIcon, Download, Trash2, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { useDict } from "@/lib/i18n/client";

type FileRow = {
  id: string;
  name: string;
  storage_path: string;
  size: number | null;
  created_at: string;
};

const BUCKET = "job-files";

function prettySize(bytes: number | null) {
  if (!bytes) return "";
  const kb = bytes / 1024;
  return kb < 1024 ? `${kb.toFixed(0)} KB` : `${(kb / 1024).toFixed(1)} MB`;
}

export function FilesSection({
  orgId,
  jobId,
  initialFiles,
  readOnly = false,
}: {
  orgId: string;
  jobId: string;
  initialFiles: FileRow[];
  /** Demo sessions: storage writes are RLS-blocked, so hide upload/delete. */
  readOnly?: boolean;
}) {
  const d = useDict();
  const supabase = createClient();
  const router = useRouter();
  const [files, setFiles] = useState<FileRow[]>(initialFiles);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);

    const path = `${orgId}/${jobId}/${crypto.randomUUID()}-${file.name}`;
    const { error: upErr } = await supabase.storage.from(BUCKET).upload(path, file);
    if (upErr) {
      setError(upErr.message);
      setBusy(false);
      return;
    }

    const { data, error: insErr } = await supabase
      .from("files")
      .insert({
        org_id: orgId,
        job_id: jobId,
        name: file.name,
        storage_path: path,
        mime: file.type,
        size: file.size,
      })
      .select("id, name, storage_path, size, created_at")
      .single();

    if (insErr) setError(insErr.message);
    else setFiles((f) => [data as FileRow, ...f]);

    setBusy(false);
    e.target.value = "";
    router.refresh();
  }

  async function onDownload(path: string) {
    const { data } = await supabase.storage.from(BUCKET).createSignedUrl(path, 60);
    if (data?.signedUrl) window.open(data.signedUrl, "_blank");
  }

  async function onDelete(file: FileRow) {
    setBusy(true);
    await supabase.storage.from(BUCKET).remove([file.storage_path]);
    await supabase.from("files").delete().eq("id", file.id);
    setFiles((f) => f.filter((x) => x.id !== file.id));
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="rounded-(--radius) border border-border bg-surface p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="label-industrial">{d.files.files}</p>
        {!readOnly && (
          <label>
            <input type="file" className="hidden" onChange={onUpload} disabled={busy} />
            <span className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-(--radius) bg-chrome px-3 text-xs font-semibold text-charcoal-fg hover:bg-steel">
              {busy ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              {d.files.upload}
            </span>
          </label>
        )}
      </div>

      {error && <p className="mb-2 text-sm text-danger">{error}</p>}

      {!files.length ? (
        <p className="text-sm text-muted">{d.files.noFiles}</p>
      ) : (
        <div className="divide-y divide-border">
          {files.map((f) => (
            <div key={f.id} className="flex items-center justify-between gap-3 py-2">
              <span className="flex min-w-0 items-center gap-2 text-sm">
                <FileIcon size={16} className="shrink-0 text-muted" />
                <span className="truncate">{f.name}</span>
                <span className="shrink-0 text-xs text-muted">{prettySize(f.size)}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <Button type="button" variant="ghost" size="icon" className="h-8 w-8" onClick={() => onDownload(f.storage_path)}>
                  <Download size={15} />
                </Button>
                {!readOnly && (
                  <Button type="button" variant="ghost" size="icon" className="h-8 w-8 text-danger" onClick={() => onDelete(f)}>
                    <Trash2 size={15} />
                  </Button>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
