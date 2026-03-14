"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

type DocumentOption = {
  id: string;
  label: string;
};

type DocumentItem = {
  id: string;
  documentType: string;
  fileName: string;
  createdAt: string;
  signedUrl: string | null;
};

function extractErrorMessage(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object") {
    const error = (payload as { error?: { message?: string } }).error;
    if (error?.message) {
      return error.message;
    }
  }

  return fallback;
}

export function DocumentsPanel({
  title,
  description,
  scope,
  options,
  canUpload,
  documentTypes,
  emptyState,
  hideSelector = false
}: {
  title: string;
  description: string;
  scope: "policy" | "claim";
  options: DocumentOption[];
  canUpload: boolean;
  documentTypes: string[];
  emptyState: string;
  hideSelector?: boolean;
}) {
  const [selectedId, setSelectedId] = useState(options[0]?.id ?? "");
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [documentType, setDocumentType] = useState(documentTypes[0] ?? "general_document");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setSelectedId(options[0]?.id ?? "");
  }, [options]);

  useEffect(() => {
    async function loadDocuments() {
      if (!selectedId) {
        setDocuments([]);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const query = scope === "claim" ? `claimId=${selectedId}` : `policyId=${selectedId}`;
        const response = await fetch(`/api/documents?${query}`, { method: "GET", cache: "no-store" });
        const payload = await response.json();

        if (!response.ok) {
          throw new Error(extractErrorMessage(payload, "Failed to load documents."));
        }

        setDocuments((payload as { data?: { documents?: DocumentItem[] } }).data?.documents ?? []);
      } catch (caughtError) {
        setError(caughtError instanceof Error ? caughtError.message : "Failed to load documents.");
      } finally {
        setLoading(false);
      }
    }

    void loadDocuments();
  }, [scope, selectedId]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedId || !file) {
      setError("Choose a record and document file before uploading.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const formData = new FormData();
      formData.append(scope === "claim" ? "claimId" : "policyId", selectedId);
      formData.append("documentType", documentType);
      formData.append("file", file);

      const response = await fetch("/api/documents", {
        method: "POST",
        body: formData
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(extractErrorMessage(payload, "Failed to upload document."));
      }

      const uploaded = (payload as { data?: { fileName?: string } }).data?.fileName;
      setSuccess(uploaded ? `${uploaded} uploaded successfully.` : "Document uploaded successfully.");
      setFile(null);

      const query = scope === "claim" ? `claimId=${selectedId}` : `policyId=${selectedId}`;
      const refreshResponse = await fetch(`/api/documents?${query}`, { method: "GET", cache: "no-store" });
      const refreshPayload = await refreshResponse.json();
      setDocuments((refreshPayload as { data?: { documents?: DocumentItem[] } }).data?.documents ?? []);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Failed to upload document.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {options.length === 0 ? (
          <div className="rounded-2xl border p-4 text-sm text-muted-foreground">{emptyState}</div>
        ) : (
          <>
            {!hideSelector ? (
              <label className="space-y-2 text-sm">
                <span className="font-medium">{scope === "claim" ? "Claim" : "Policy"}</span>
                <select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setSelectedId(event.target.value)} value={selectedId}>
                  {options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {canUpload ? (
              <form className="grid gap-4 rounded-2xl border bg-secondary/20 p-4 md:grid-cols-[1fr_1fr_auto]" onSubmit={handleSubmit}>
                <label className="space-y-2 text-sm">
                  <span className="font-medium">Document Type</span>
                  <select className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setDocumentType(event.target.value)} value={documentType}>
                    {documentTypes.map((type) => (
                      <option key={type} value={type}>
                        {type.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-2 text-sm">
                  <span className="font-medium">File</span>
                  <input className="w-full rounded-xl border bg-background px-3 py-2" onChange={(event) => setFile(event.target.files?.[0] ?? null)} type="file" />
                </label>
                <div className="flex items-end">
                  <Button disabled={submitting} type="submit">
                    {submitting ? "Uploading..." : "Upload"}
                  </Button>
                </div>
              </form>
            ) : null}
            {success ? <p className="text-sm text-emerald-600">{success}</p> : null}
            {error ? <p className="text-sm text-red-600">{error}</p> : null}
            {loading ? <p className="text-sm text-muted-foreground">Loading documents...</p> : null}
            {!loading && documents.length === 0 ? <p className="text-sm text-muted-foreground">No documents available for the selected record.</p> : null}
            <div className="space-y-3">
              {documents.map((document) => (
                <div key={document.id} className="flex flex-col gap-2 rounded-2xl border p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium">{document.fileName}</p>
                    <p className="text-muted-foreground">{document.documentType.replaceAll("_", " ")} · {formatDate(document.createdAt)}</p>
                  </div>
                  {document.signedUrl ? (
                    <a className="text-sm font-medium text-sky-600 hover:underline" href={document.signedUrl} rel="noreferrer" target="_blank">
                      View File
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}


