import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import {
  AssignedInstallationJob,
  CompleteJobPayload,
  InstallationMaterialType,
  InstallationService,
} from '../../core/services/installation.service';

type MaterialForm = FormGroup<{
  itemType: import('@angular/forms').FormControl<InstallationMaterialType>;
  itemName: import('@angular/forms').FormControl<string>;
  serialNumber: import('@angular/forms').FormControl<string>;
  quantity: import('@angular/forms').FormControl<number>;
}>;

@Component({
  selector: 'app-engineer-job-list',
  imports: [ReactiveFormsModule],
  templateUrl: './engineer-job-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:online)': 'refreshConnectivity()',
    '(window:offline)': 'refreshConnectivity()',
  },
})
export class EngineerJobListComponent implements OnInit {
  private readonly installationService = inject(InstallationService);
  private readonly formBuilder = inject(FormBuilder);

  readonly jobs = signal<AssignedInstallationJob[]>([]);
  readonly page = signal(1);
  readonly pageSize = 10;
  readonly online = signal(this.readOnlineStatus());
  readonly simulateOffline = signal(false);
  readonly offlineMode = computed(() => this.simulateOffline() || !this.online());
  readonly loading = signal(false);
  readonly submitting = signal(false);
  readonly syncing = signal(false);
  readonly dialogOpen = signal(false);
  readonly selectedJob = signal<AssignedInstallationJob | null>(null);
  readonly errorMessage = signal<string | null>(null);
  readonly conflictMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly pendingCompletions = this.installationService.pendingCompletions;

  readonly form = this.formBuilder.nonNullable.group({
    evidencePhotoUrl: ['', [Validators.required, Validators.pattern(/^https?:\/\/.+/i)]],
    engineerNotes: [''],
    materials: this.formBuilder.array<MaterialForm>([this.createMaterialForm()]),
  });

  ngOnInit(): void {
    this.loadJobs();
  }

  get materials(): FormArray<MaterialForm> {
    return this.form.controls.materials;
  }

  refreshConnectivity(): void {
    this.online.set(this.readOnlineStatus());
  }

  setOfflineSimulation(enabled: boolean): void {
    this.simulateOffline.set(enabled);
  }

  loadJobs(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.installationService
      .getAssignedJobs(this.page(), this.pageSize)
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (jobs) => this.jobs.set(jobs),
        error: () => this.errorMessage.set('Assigned jobs could not be loaded. Please retry.'),
      });
  }

  changePage(direction: -1 | 1): void {
    const targetPage = this.page() + direction;
    if (targetPage < 1 || (direction > 0 && this.jobs().length < this.pageSize)) return;
    this.page.set(targetPage);
    this.loadJobs();
  }

  openCompletionDialog(job: AssignedInstallationJob): void {
    this.selectedJob.set(job);
    this.form.reset({ evidencePhotoUrl: '', engineerNotes: '', materials: [] });
    this.materials.clear();
    this.addMaterial();
    this.errorMessage.set(null);
    this.conflictMessage.set(null);
    this.dialogOpen.set(true);
  }

  closeCompletionDialog(): void {
    this.dialogOpen.set(false);
    this.selectedJob.set(null);
    this.form.reset();
  }

  addMaterial(): void {
    this.materials.push(this.createMaterialForm());
  }

  removeMaterial(index: number): void {
    this.materials.removeAt(index);
  }

  submitCompletion(): void {
    const job = this.selectedJob();
    if (!job || this.form.invalid || this.submitting()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const payload: CompleteJobPayload = {
      evidencePhotoUrl: values.evidencePhotoUrl,
      engineerNotes: values.engineerNotes,
      offlineSyncId: globalThis.crypto.randomUUID(),
      completedAt: new Date().toISOString(),
      materials: values.materials.map((material) => ({
        itemType: material.itemType,
        itemName: material.itemName,
        ...(material.serialNumber ? { serialNumber: material.serialNumber } : {}),
        quantity: material.quantity,
      })),
    };

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.conflictMessage.set(null);
    this.installationService
      .submitCompletion(job.id, payload, this.simulateOffline())
      .pipe(finalize(() => this.submitting.set(false)))
      .subscribe({
        next: ({ queued }) => {
          this.successMessage.set(
            queued ? 'Completion saved. It will sync when online.' : 'Installation completed.',
          );
          this.closeCompletionDialog();
          if (!queued) this.loadJobs();
        },
        error: (error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 409) {
            this.conflictMessage.set(
              'This job changed on the server and could not be completed. Contact the office to resolve the conflict.',
            );
            return;
          }
          this.errorMessage.set(
            'Completion could not be submitted. Your work has not been cleared.',
          );
        },
      });
  }

  syncPendingJobs(): void {
    if (this.offlineMode() || this.pendingCompletions().length === 0 || this.syncing()) return;

    this.syncing.set(true);
    this.errorMessage.set(null);
    this.conflictMessage.set(null);
    this.installationService
      .syncPendingJobs()
      .pipe(finalize(() => this.syncing.set(false)))
      .subscribe({
        next: (results) => {
          const conflicts = results.filter((result) => result.status === 'conflict').length;
          const failures = results.filter((result) => result.status === 'failed').length;
          if (conflicts) {
            this.conflictMessage.set(
              `${conflicts} queued completion${conflicts === 1 ? '' : 's'} conflicted with server changes. Contact the office to resolve them.`,
            );
          }
          if (failures)
            this.errorMessage.set(`${failures} queued completion(s) could not be synced.`);
          if (!conflicts && !failures) this.successMessage.set('All pending jobs synced.');
          this.loadJobs();
        },
        error: () => this.errorMessage.set('Pending jobs could not be synced. Please retry.'),
      });
  }

  isPendingSync(jobId: string): boolean {
    return this.pendingCompletions().some((completion) => completion.jobId === jobId);
  }

  statusFor(job: AssignedInstallationJob): string {
    return this.isPendingSync(job.id) ? 'Pending Sync' : job.status;
  }

  customerName(job: AssignedInstallationJob): string {
    return job.customerName ?? job.customer?.name ?? 'Customer';
  }

  addressLabel(job: AssignedInstallationJob): string {
    const address = job.address ?? job.serviceAddress;
    return address
      ? [address.street, address.city, address.state, address.postalCode].filter(Boolean).join(', ')
      : 'Address unavailable';
  }

  scheduledDate(value: string | null): string {
    return value ? new Date(value).toLocaleDateString() : 'Not scheduled';
  }

  private createMaterialForm(): MaterialForm {
    return this.formBuilder.nonNullable.group({
      itemType: this.formBuilder.nonNullable.control<InstallationMaterialType>(
        'Device',
        Validators.required,
      ),
      itemName: ['', Validators.required],
      serialNumber: [''],
      quantity: [1, [Validators.required, Validators.min(1)]],
    });
  }

  private readOnlineStatus(): boolean {
    return typeof navigator === 'undefined' || navigator.onLine;
  }
}
