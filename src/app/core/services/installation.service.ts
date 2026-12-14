import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, catchError, concatMap, from, map, of, tap, throwError, toArray } from 'rxjs';
import { environment } from '../../../environment/environment';
import { DEMO_INSTALLATION_JOBS } from '../data/demo-data';
import { AuthService } from './auth.service';

const PENDING_COMPLETIONS_KEY = 'fieldsync.installations.pending-completions';

export type InstallationMaterialType = 'Device' | 'Cable' | 'Connector' | 'Hardware';

export interface CompletionMaterial {
  itemType: InstallationMaterialType;
  itemName: string;
  serialNumber?: string;
  quantity: number;
}

export interface CompleteJobPayload {
  evidencePhotoUrl: string;
  engineerNotes: string;
  offlineSyncId: string;
  completedAt: string;
  materials: CompletionMaterial[];
}

export interface AssignedInstallationJob {
  id: string;
  jobNumber: string;
  status: string;
  scheduledAt: string | null;
  customerName?: string;
  customer?: { name?: string };
  address?: InstallationAddress;
  serviceAddress?: InstallationAddress;
}

export interface InstallationAddress {
  street: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface PendingCompletion {
  jobId: string;
  payload: CompleteJobPayload;
  queuedAt: string;
}

export interface PendingSyncResult {
  jobId: string;
  offlineSyncId: string;
  status: 'synced' | 'conflict' | 'failed';
}

@Injectable({ providedIn: 'root' })
export class InstallationService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly jobsUrl = `${environment.apiBaseUrl}/installation-jobs`;

  readonly pendingCompletions = signal<PendingCompletion[]>(this.readPendingCompletions());

  getAssignedJobs(page = 1, pageSize = 10): Observable<AssignedInstallationJob[]> {
    const params = new HttpParams().set('page', page).set('pageSize', pageSize);
    return this.http
      .get<AssignedInstallationJob[]>(this.jobsUrl, { params })
      .pipe(
        catchError((error: unknown) =>
          error instanceof HttpErrorResponse && error.status === 0
            ? of(
                DEMO_INSTALLATION_JOBS.filter((job) =>
                  this.auth.currentBranchId() === 'b2222222-2222-4222-a222-222222222222'
                    ? job.id.includes('south')
                    : job.id.includes('north'),
                ),
              )
            : throwError(() => error),
        ),
      );
  }

  completeJobSync(jobId: string, payload: CompleteJobPayload): Observable<void> {
    return this.http.post<void>(
      `${this.jobsUrl}/${encodeURIComponent(jobId)}/complete-sync`,
      payload,
    );
  }

  submitCompletion(
    jobId: string,
    payload: CompleteJobPayload,
    simulateOffline = false,
  ): Observable<{ queued: boolean }> {
    if (simulateOffline || this.isBrowserOffline()) {
      this.queueCompletion(jobId, payload);
      return of({ queued: true });
    }

    return this.completeJobSync(jobId, payload).pipe(
      map(() => ({ queued: false })),
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 0) {
          this.queueCompletion(jobId, payload);
          return of({ queued: true });
        }
        return throwError(() => error);
      }),
    );
  }

  queueCompletion(jobId: string, payload: CompleteJobPayload): void {
    const queued = this.pendingCompletions();
    if (queued.some((completion) => completion.payload.offlineSyncId === payload.offlineSyncId))
      return;
    this.updateQueue([...queued, { jobId, payload, queuedAt: new Date().toISOString() }]);
  }

  syncPendingJobs(): Observable<PendingSyncResult[]> {
    return from(this.pendingCompletions()).pipe(
      concatMap((completion) =>
        this.completeJobSync(completion.jobId, completion.payload).pipe(
          map((): PendingSyncResult => ({
            jobId: completion.jobId,
            offlineSyncId: completion.payload.offlineSyncId,
            status: 'synced',
          })),
          tap((result) => this.removeFromQueue(result.offlineSyncId)),
          catchError((error: unknown) =>
            of<PendingSyncResult>({
              jobId: completion.jobId,
              offlineSyncId: completion.payload.offlineSyncId,
              status:
                error instanceof HttpErrorResponse && error.status === 409 ? 'conflict' : 'failed',
            }),
          ),
        ),
      ),
      toArray(),
    );
  }

  private removeFromQueue(offlineSyncId: string): void {
    this.updateQueue(
      this.pendingCompletions().filter(
        (completion) => completion.payload.offlineSyncId !== offlineSyncId,
      ),
    );
  }

  private updateQueue(queue: PendingCompletion[]): void {
    this.pendingCompletions.set(queue);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(PENDING_COMPLETIONS_KEY, JSON.stringify(queue));
      }
    } catch {}
  }

  private readPendingCompletions(): PendingCompletion[] {
    try {
      if (typeof localStorage === 'undefined') return [];
      const saved = localStorage.getItem(PENDING_COMPLETIONS_KEY);
      return saved ? (JSON.parse(saved) as PendingCompletion[]) : [];
    } catch {
      return [];
    }
  }

  private isBrowserOffline(): boolean {
    return typeof navigator !== 'undefined' && !navigator.onLine;
  }
}
