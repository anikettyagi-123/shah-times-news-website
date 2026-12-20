import "server-only";

/**
 * Small server-side Firestore REST client for public, read-only website data.
 *
 * The key optimization is StructuredQuery.select: Firestore returns only the
 * requested fields instead of transferring entire news/media/epaper documents
 * and discarding unused fields after download. Requests remain unauthenticated
 * so the project's Firestore Security Rules continue to enforce public reads.
 */

type FirestoreScalar = string | number | boolean | null;

type FirestoreRestValue =
  | { stringValue: string }
  | { booleanValue: boolean }
  | { integerValue: string }
  | { doubleValue: number }
  | { nullValue: null };

export type FirestoreRestFilter =
  | {
      fieldFilter: {
        field: { fieldPath: string };
        op: "EQUAL" | "GREATER_THAN" | "GREATER_THAN_OR_EQUAL" | "LESS_THAN" | "LESS_THAN_OR_EQUAL" | "ARRAY_CONTAINS" | "IN";
        value: FirestoreRestValue;
      };
    }
  | {
      compositeFilter: {
        op: "AND" | "OR";
        filters: FirestoreRestFilter[];
      };
    };

export type PublicFirestoreDocument = {
  id: string;
  data(): Record<string, unknown>;
};

type FirestoreRestDocument = {
  name?: string;
  fields?: Record<string, unknown>;
};

function getFirestoreConfig() {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim();
  const apiKey = process.env.NEXT_PUBLIC_FIREBASE_API_KEY?.trim();
  if (!projectId || !apiKey) {
    throw new Error("NEXT_PUBLIC_FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_API_KEY are required for public Firestore reads.");
  }

  const documentRootName = `projects/${projectId}/databases/(default)/documents`;
  const root = `https://firestore.googleapis.com/v1/${documentRootName}`;
  return { root, apiKey, documentRootName };
}

function encodeValue(value: FirestoreScalar): FirestoreRestValue {
  if (value === null) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (Number.isInteger(value)) return { integerValue: String(value) };
  return { doubleValue: value };
}

export function firestoreEquals(fieldPath: string, value: FirestoreScalar): FirestoreRestFilter {
  return {
    fieldFilter: {
      field: { fieldPath },
      op: "EQUAL",
      value: encodeValue(value),
    },
  };
}

export function firestoreOr(...filters: FirestoreRestFilter[]): FirestoreRestFilter {
  return { compositeFilter: { op: "OR", filters } };
}

export function firestoreAnd(...filters: FirestoreRestFilter[]): FirestoreRestFilter {
  return { compositeFilter: { op: "AND", filters } };
}

function decodeFirestoreValue(value: unknown): unknown {
  if (!value || typeof value !== "object") return undefined;
  const item = value as Record<string, unknown>;

  if ("stringValue" in item) return item.stringValue;
  if ("booleanValue" in item) return item.booleanValue;
  if ("integerValue" in item) {
    const number = Number(item.integerValue);
    return Number.isSafeInteger(number) ? number : item.integerValue;
  }
  if ("doubleValue" in item) return item.doubleValue;
  if ("timestampValue" in item) return item.timestampValue;
  if ("nullValue" in item) return null;
  if ("referenceValue" in item) return item.referenceValue;
  if ("bytesValue" in item) return item.bytesValue;
  if ("geoPointValue" in item) return item.geoPointValue;
  if ("arrayValue" in item) {
    const array = item.arrayValue as { values?: unknown[] } | undefined;
    return (array?.values ?? []).map(decodeFirestoreValue);
  }
  if ("mapValue" in item) {
    const map = item.mapValue as { fields?: Record<string, unknown> } | undefined;
    return decodeFirestoreFields(map?.fields ?? {});
  }
  return undefined;
}

function decodeFirestoreFields(fields: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).map(([key, value]) => [key, decodeFirestoreValue(value)]),
  );
}

function toPublicDocument(document: FirestoreRestDocument): PublicFirestoreDocument | null {
  if (!document.name) return null;
  const id = document.name.split("/").at(-1);
  if (!id) return null;
  const data = decodeFirestoreFields(document.fields ?? {});
  return { id, data: () => data };
}

function collectionEndpoint(collectionPath: string[]): string {
  if (!collectionPath.length || collectionPath.length % 2 !== 1) {
    throw new Error("A Firestore collection path must contain an odd number of path segments.");
  }
  const { root } = getFirestoreConfig();
  const parentSegments = collectionPath.slice(0, -1);
  const parent = parentSegments.length
    ? `${root}/${parentSegments.map(encodeURIComponent).join("/")}`
    : root;
  return `${parent}:runQuery`;
}

/** Query a public collection while transferring only the explicitly selected fields. */
export async function queryPublicFirestore(
  collectionPath: string[],
  fieldPaths: string[],
  where?: FirestoreRestFilter,
  maxResults = 10_000,
  startAfterDocumentId?: string,
): Promise<PublicFirestoreDocument[]> {
  const { apiKey, documentRootName } = getFirestoreConfig();
  const endpoint = `${collectionEndpoint(collectionPath)}?key=${encodeURIComponent(apiKey)}`;
  const structuredQuery: Record<string, unknown> = {
    from: [{ collectionId: collectionPath[collectionPath.length - 1] }],
    select: {
      fields: [...new Set(["__name__", ...fieldPaths])].map((fieldPath) => ({ fieldPath })),
    },
    // Explicit stable ordering is required so cursor pages never overlap or
    // skip documents between cache batches.
    orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
    limit: Math.max(1, Math.min(10_000, Math.floor(maxResults))),
  };
  if (where) structuredQuery.where = where;

  // Cursor pagination keeps each persistent Next.js cache entry small. Using
  // __name__ provides a stable unique ordering without OFFSET (which scans and
  // bills for documents it skips).
  if (startAfterDocumentId) {
    const collectionResourcePath = collectionPath.join("/");
    const documentName = `${documentRootName}/${collectionResourcePath}/${startAfterDocumentId}`;
    structuredQuery.startAt = {
      values: [{ referenceValue: documentName }],
      before: false,
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const headers = new Headers({ "Content-Type": "application/json" });
  if (siteUrl) headers.set("Referer", siteUrl);

  const response = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ structuredQuery }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Firestore projected query failed (${response.status}): ${detail.slice(0, 500)}`);
  }

  const results = await response.json() as Array<{ document?: FirestoreRestDocument }>;
  return results
    .map((result) => result.document ? toPublicDocument(result.document) : null)
    .filter((item): item is PublicFirestoreDocument => Boolean(item));
}

/** Read one public document; a field mask can be used for small metadata checks. */
export async function getPublicFirestoreDocument(
  documentPath: string[],
  fieldPaths?: string[],
): Promise<PublicFirestoreDocument | null> {
  if (!documentPath.length || documentPath.length % 2 !== 0) {
    throw new Error("A Firestore document path must contain an even number of path segments.");
  }

  const { root, apiKey } = getFirestoreConfig();
  const endpoint = new URL(`${root}/${documentPath.map(encodeURIComponent).join("/")}`);
  endpoint.searchParams.set("key", apiKey);
  for (const fieldPath of fieldPaths ?? []) endpoint.searchParams.append("mask.fieldPaths", fieldPath);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const headers = new Headers();
  if (siteUrl) headers.set("Referer", siteUrl);

  const response = await fetch(endpoint, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Firestore document read failed (${response.status}): ${detail.slice(0, 500)}`);
  }

  return toPublicDocument(await response.json() as FirestoreRestDocument);
}
