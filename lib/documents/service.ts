import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SessionContext } from "@/types/domain";

type DocumentListInput = {
  policyId?: string;
  claimId?: string;
};

type UploadDocumentInput = {
  policyId?: string;
  claimId?: string;
  documentType: string;
  file: File;
};

function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "-");
}

async function resolvePolicyCustomerId(policyId: string) {
  const supabase = createServerSupabaseClient();
  const { data: policy, error: policyError } = await supabase
    .from("policies")
    .select("id, policyholder_id")
    .eq("id", policyId)
    .single();

  if (policyError || !policy) {
    throw new Error("Policy not found for document upload.");
  }

  const { data: policyholder, error: policyholderError } = await supabase
    .from("policyholders")
    .select("customer_id")
    .eq("id", policy.policyholder_id)
    .single();

  if (policyholderError || !policyholder) {
    throw new Error("Policyholder not found for document upload.");
  }

  return { policyId: policy.id, customerId: policyholder.customer_id as string };
}

async function resolveClaimContext(claimId: string) {
  const supabase = createServerSupabaseClient();
  const { data: claim, error: claimError } = await supabase
    .from("claims")
    .select("id, policy_id, customer_id")
    .eq("id", claimId)
    .single();

  if (claimError || !claim) {
    throw new Error("Claim not found for document upload.");
  }

  return {
    claimId: claim.id,
    policyId: claim.policy_id as string,
    customerId: claim.customer_id as string
  };
}

export async function listDocuments(session: SessionContext, input: DocumentListInput) {
  const supabase = createServerSupabaseClient();
  let query = supabase
    .from("documents")
    .select("id, policy_id, claim_id, customer_id, storage_bucket, storage_path, document_type, created_at")
    .order("created_at", { ascending: false });

  if (input.policyId) {
    query = query.eq("policy_id", input.policyId);
  }

  if (input.claimId) {
    query = query.eq("claim_id", input.claimId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to load documents: ${error.message}`);
  }

  const documents = await Promise.all(
    (data ?? []).map(async (document) => {
      const { data: signedUrlData } = await supabase.storage.from(document.storage_bucket).createSignedUrl(document.storage_path, 60 * 15);

      return {
        id: document.id,
        policyId: document.policy_id,
        claimId: document.claim_id,
        customerId: document.customer_id,
        documentType: document.document_type,
        fileName: document.storage_path.split("/").pop() ?? document.storage_path,
        storagePath: document.storage_path,
        createdAt: document.created_at,
        signedUrl: signedUrlData?.signedUrl ?? null
      };
    })
  );

  return {
    tenantId: session.tenantId,
    documents
  };
}

export async function uploadDocument(session: SessionContext, input: UploadDocumentInput) {
  if (!input.file || !input.file.size) {
    throw new Error("A document file is required.");
  }

  if (!input.documentType.trim()) {
    throw new Error("Document type is required.");
  }

  if (session.role === "customer" && !input.claimId) {
    throw new Error("Customers can upload evidence only for claims.");
  }

  if (session.role === "agent" && !input.policyId) {
    throw new Error("Agents can upload documents only for policies.");
  }

  const supabase = createServerSupabaseClient();
  let policyId = input.policyId;
  let claimId = input.claimId;
  let customerId: string | null = null;

  if (claimId) {
    const claimContext = await resolveClaimContext(claimId);
    claimId = claimContext.claimId;
    policyId = claimContext.policyId;
    customerId = claimContext.customerId;
  } else if (policyId) {
    const policyContext = await resolvePolicyCustomerId(policyId);
    policyId = policyContext.policyId;
    customerId = policyContext.customerId;
  } else {
    throw new Error("Select a policy or claim for the document.");
  }

  const safeName = sanitizeFileName(input.file.name || `${input.documentType}.bin`);
  const scope = claimId ? `claims/${claimId}` : `policies/${policyId}`;
  const storagePath = `${session.tenantId}/${scope}/${Date.now()}-${safeName}`;
  const fileBuffer = Buffer.from(await input.file.arrayBuffer());

  const { error: uploadError } = await supabase.storage.from("insureflow-documents").upload(storagePath, fileBuffer, {
    contentType: input.file.type || "application/octet-stream",
    upsert: false
  });

  if (uploadError) {
    throw new Error(`Failed to upload document: ${uploadError.message}`);
  }

  const documentId = crypto.randomUUID();
  const { error: insertError } = await supabase.from("documents").insert({
    id: documentId,
    tenant_id: session.tenantId,
    policy_id: policyId,
    claim_id: claimId ?? null,
    customer_id: customerId,
    storage_bucket: "insureflow-documents",
    storage_path: storagePath,
    document_type: input.documentType,
    created_by: session.userId
  });

  if (insertError) {
    await supabase.storage.from("insureflow-documents").remove([storagePath]);
    throw new Error(`Failed to register document: ${insertError.message}`);
  }

  const { data: signedUrlData } = await supabase.storage.from("insureflow-documents").createSignedUrl(storagePath, 60 * 15);

  return {
    id: documentId,
    policyId,
    claimId: claimId ?? null,
    customerId,
    documentType: input.documentType,
    fileName: safeName,
    createdAt: new Date().toISOString(),
    signedUrl: signedUrlData?.signedUrl ?? null
  };
}

