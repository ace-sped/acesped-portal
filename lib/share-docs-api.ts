import { markShareDocsSeen } from '@/lib/share-docs-seen';

export type SharedDocComment = {
  id: string;
  author: string;
  content: string;
  createdAt: string;
};

export type SharedDocRecord = {
  id: string;
  title: string;
  description: string;
  fileName?: string;
  recipients: string[];
  creatorEmail: string;
  status: string;
  comments: SharedDocComment[];
  createdAt: string;
};

export async function loadSharedDocuments(): Promise<SharedDocRecord[]> {
  markShareDocsSeen();
  const res = await fetch('/api/share-docs');
  const data = await res.json();
  if (!data.success || !Array.isArray(data.docs)) return [];
  return data.docs.map((doc: SharedDocRecord) => ({
    ...doc,
    comments: Array.isArray(doc.comments) ? doc.comments : [],
  }));
}

export async function createSharedDocument(input: {
  title: string;
  description: string;
  fileName?: string;
  recipients: string[];
  creatorEmail?: string;
  status?: string;
}) {
  const res = await fetch('/api/share-docs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  const data = await res.json();
  if (!data.success || !data.doc) {
    throw new Error(data.message || 'Failed to share document');
  }
  return data.doc as SharedDocRecord;
}

export async function commentOnSharedDocument(id: string, content: string) {
  const res = await fetch('/api/share-docs', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id, content }),
  });
  const data = await res.json();
  if (!data.success || !data.doc) {
    throw new Error(data.message || 'Failed to add comment');
  }
  return data.doc as SharedDocRecord;
}
