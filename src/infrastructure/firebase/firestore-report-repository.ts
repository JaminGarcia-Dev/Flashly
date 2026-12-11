import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';

import type {
  ContentReport,
  ErrorListener,
  ReportInput,
  ReportKind,
  ReportRepository,
  ReportStatus,
  Unsubscribe,
} from '@/domain/ports';

const COLLECTION = 'reports';

const toKind = (v: unknown): ReportKind => (v === 'message' || v === 'story' ? v : 'moment');
const toStatus = (v: unknown): ReportStatus => (v === 'removed' || v === 'dismissed' ? v : 'pending');

/** Reportes de contenido para moderación (colección "reports", lectura y gestión exclusiva de admins). */
export class FirestoreReportRepository implements ReportRepository {
  constructor(private readonly db: Firestore) {}

  async report(input: ReportInput): Promise<void> {
    await addDoc(collection(this.db, COLLECTION), { ...input, createdAt: serverTimestamp() });
  }

  observeReports(onChange: (reports: ContentReport[]) => void, onError: ErrorListener): Unsubscribe {
    const q = query(collection(this.db, COLLECTION), orderBy('createdAt', 'desc'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        const now = Date.now();
        onChange(
          snap.docs.map((d) => {
            const data = d.data({ serverTimestamps: 'estimate' });
            return {
              id: d.id,
              kind: toKind(data.kind),
              targetId: String(data.targetId ?? ''),
              authorId: String(data.authorId ?? ''),
              reportedBy: String(data.reportedBy ?? ''),
              createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : now,
              status: toStatus(data.status),
              resolvedBy: typeof data.resolvedBy === 'string' && data.resolvedBy ? data.resolvedBy : undefined,
              resolvedAt:
                data.resolvedAt instanceof Timestamp
                  ? data.resolvedAt.toMillis()
                  : typeof data.resolvedAt === 'number'
                    ? data.resolvedAt
                    : undefined,
            };
          }),
        );
      },
      onError,
    );
  }

  async resolveReport(reportId: string, status: Exclude<ReportStatus, 'pending'>, resolvedBy: string): Promise<void> {
    await updateDoc(doc(this.db, COLLECTION, reportId), {
      status,
      resolvedBy,
      resolvedAt: serverTimestamp(),
    });
  }

  async deleteReport(reportId: string): Promise<void> {
    await deleteDoc(doc(this.db, COLLECTION, reportId));
  }
}
