"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Folder, File as FileIcon, ChevronRight, ArrowLeft, RefreshCw, Upload, Loader2 } from "lucide-react";

type S3File = {
  Key: string;
  Size: number;
  LastModified: string;
};

type ObjectsResponse = {
  files: S3File[];
  folders: string[];
};

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"]; 
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
}

function stripTrailingSlash(name: string): string {
  return name.endsWith("/") ? name.slice(0, -1) : name;
}

export default function FileBrowser(): React.ReactElement {
  const [prefix, setPrefix] = React.useState<string>("");
  const [data, setData] = React.useState<ObjectsResponse>({ files: [], folders: [] });
  const [loading, setLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);
  const [uploadingFolder, setUploadingFolder] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const load = React.useCallback(async (currentPrefix: string) => {
    try {
      setLoading(true);
      setError(null);
      const query = currentPrefix ? `?prefix=${encodeURIComponent(currentPrefix)}` : "";
      const res = await fetch(`/api/objects${query}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const json: ObjectsResponse = await res.json();
      setData({ files: json.files ?? [], folders: json.folders ?? [] });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void load(prefix);
  }, [prefix, load]);

  const pathSegments = React.useMemo(() => {
    if (!prefix) return [] as string[];
    return prefix.split("/").filter(Boolean);
  }, [prefix]);

  const onNavigateUp = (): void => {
    if (!prefix) return;
    const parts = pathSegments.slice(0, -1);
    const newPrefix = parts.length ? parts.join("/") + "/" : "";
    setPrefix(newPrefix);
  };

  const onOpenFolder = (folderNameWithSlash: string): void => {
    const next = prefix + folderNameWithSlash;
    setPrefix(next);
  };

  const onClickUploadForFolder = (folderNameWithSlash: string): void => {
    setUploadingFolder(folderNameWithSlash);
    fileInputRef.current?.click();
  };

  const onFileChosen: React.ChangeEventHandler<HTMLInputElement> = async (e) => {
    const file = e.target.files?.[0] ?? null;
    // Reset input so selecting the same file again triggers change
    e.currentTarget.value = "";
    if (!file || !uploadingFolder) return;

    try {
      setLoading(true);
      const key = `${prefix}${uploadingFolder}${file.name}`;
      const res = await fetch(`/api/upload/?key=${encodeURIComponent(key)}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`Failed to get upload URL: ${res.status}`);
      const json: { url: string } = await res.json();
      if (!json.url) throw new Error("Upload URL missing in response");

      const put = await fetch(json.url, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type || "application/octet-stream",
        },
      });
      if (!put.ok) throw new Error(`Upload failed: ${put.status}`);
      await load(prefix);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Upload error");
    } finally {
      setUploadingFolder(null);
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-5xl p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Button variant="ghost" size="sm" onClick={onNavigateUp} disabled={!prefix} aria-label="Go up one level">
            <ArrowLeft className="size-4" /> Up
          </Button>
          <span className="h-5 w-px bg-border" />
          <nav aria-label="Breadcrumb" className="flex items-center gap-1">
            <button
              className="text-foreground/80 hover:text-foreground transition-colors"
              onClick={() => setPrefix("")}
            >
              Root
            </button>
            {pathSegments.map((seg, idx) => {
              const isLast = idx === pathSegments.length - 1;
              const toPrefix = pathSegments.slice(0, idx + 1).join("/") + "/";
              return (
                <span key={`${seg}-${idx}`} className="inline-flex items-center">
                  <ChevronRight className="mx-1 size-4 text-muted-foreground" />
                  {isLast ? (
                    <span className="font-medium text-foreground">{seg}</span>
                  ) : (
                    <button
                      className="text-foreground/80 hover:text-foreground transition-colors"
                      onClick={() => setPrefix(toPrefix)}
                    >
                      {seg}
                    </button>
                  )}
                </span>
              );
            })}
          </nav>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load(prefix)} aria-label="Refresh">
          <RefreshCw className="size-4" /> Refresh
        </Button>
      </div>

      <div className="mt-4 rounded-lg border bg-card">
        {loading ? (
          <div className="p-6 text-sm text-muted-foreground">Loading...</div>
        ) : error ? (
          <div className="p-6 text-sm text-destructive">{error}</div>
        ) : (
          <div className="divide-y">
            <section>
              <div className="px-4 py-2 text-xs uppercase tracking-wide text-muted-foreground">Folders</div>
              {data.folders.length === 0 ? (
                <div className="px-4 pb-4 text-sm text-muted-foreground">No folders</div>
              ) : (
                <ul className="px-2 pb-2">
                  {data.folders.map((folder) => (
                    <li key={folder} className="rounded-md px-2 py-2 transition-colors hover:bg-accent">
                      <div className="flex items-center justify-between gap-3">
                        <button
                          onClick={() => onOpenFolder(folder)}
                          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Folder className="size-5 text-amber-500" />
                          <span className="font-medium text-foreground">{stripTrailingSlash(folder)}</span>
                        </button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onClickUploadForFolder(folder)}
                          disabled={uploadingFolder === folder}
                        >
                          {uploadingFolder === folder ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Upload className="size-4" />
                          )}
                          Upload
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section>
              <div className="px-4 py-2 text-xs uppercase tracking-wide text-muted-foreground">Files</div>
              {data.files.length === 0 ? (
                <div className="px-4 pb-4 text-sm text-muted-foreground">No files</div>
              ) : (
                <ul className="px-2 pb-2">
                  {data.files.map((file) => (
                    <li key={file.Key} className="rounded-md px-2 py-2 hover:bg-accent">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <FileIcon className="size-5 text-blue-500" />
                          <div className="min-w-0">
                            <div className="truncate font-medium text-foreground">{file.Key}</div>
                            <div className="text-xs text-muted-foreground">
                              {formatBytes(file.Size)} • {new Date(file.LastModified).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        {/* Placeholder for future actions (download, delete) */}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </div>
      {/* Hidden file input for uploads */}
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        onChange={onFileChosen}
      />
    </div>
  );
}


