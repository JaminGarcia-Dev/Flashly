import type { ContentReport, ErrorListener, ReportInput, ReportRepository, ReportStatus, Unsubscribe } from '@/domain/ports';

import { LocalChangeNotifier } from './local-change-notifier';

/** Repositorio local de reportes en memoria para el modo demostración y pruebas. */
export class LocalReportRepository implements ReportRepository {
  private readonly changes = new LocalChangeNotifier();
  private items: ContentReport[];

  constructor(seed: ContentReport[] = []) {
    this.items = [...seed];
  }

  async report(input: ReportInput): Promise<void> {
    const entry: ContentReport = {
      id: `local-report-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...input,
      createdAt: Date.now(),
      status: 'pending',
    };
    this.items = [entry, ...this.items];
    this.changes.notify();
  }

  observeReports(onChange: (reports: ContentReport[]) => void, _onError: ErrorListener): Unsubscribe {
    onChange(this.items);
    return this.changes.subscribe(() => onChange(this.items));
  }

  async resolveReport(reportId: string, status: Exclude<ReportStatus, 'pending'>, resolvedBy: string): Promise<void> {
    this.items = this.items.map((item) =>
      item.id === reportId ? { ...item, status, resolvedBy, resolvedAt: Date.now() } : item,
    );
    this.changes.notify();
  }

  async deleteReport(reportId: string): Promise<void> {
    this.items = this.items.filter((item) => item.id !== reportId);
    this.changes.notify();
  }
}
