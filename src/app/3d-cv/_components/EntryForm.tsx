'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Check, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { newId, type DimensionSpec, type Entry } from '../_lib/entries';
import { CheckboxRow, SelectInput, TextInput } from './ui';

/**
 * Add / edit form for one entry of any list dimension, built from its
 * DimensionSpec. Rendered inline in place of the list (not in a dialog): a Radix
 * portal would mount outside `.cv3d-surface` and lose the module's colour tokens.
 *
 * Kept small: each field is one row (label on the left, input on the right), choices
 * are compact dropdowns, and the buttons are small pills. There is no evidence section:
 * an entry keeps any evidence it already had, unchanged.
 */

/** Compact input look for this form, on top of the shared input style. */
const COMPACT = 'rounded-lg py-1 text-xs';

const PILL =
  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--cv-primary))]';

/**
 * One field as a row: the label on the left, the input on the right, so each field
 * takes a single line. Errors and hints sit under the input.
 */
function Row({
  id,
  label,
  required,
  error,
  hint,
  top,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  /** Align the label with the top of a tall input (a text area). */
  top?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[8rem_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5">
      <label htmlFor={id} className={cn('text-xs font-semibold leading-tight', top && 'self-start pt-1.5')}>
        {label}
        {required && <span className="text-rose-600 dark:text-rose-300"> *</span>}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="col-start-2 text-[11px] font-medium text-rose-600 dark:text-rose-300">
          {error}
        </p>
      ) : (
        hint && <p className="col-start-2 text-[11px] text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}

function omit(obj: Record<string, string>, ...keys: string[]): Record<string, string> {
  return Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));
}

export default function EntryForm({
  spec,
  initial,
  presets,
  onSave,
  onCancel,
  onDelete,
}: {
  spec: DimensionSpec;
  /** The entry being edited; null when adding. */
  initial: Entry | null;
  /** Starting values for a new entry (e.g. a suggested knowledge area). */
  presets?: Record<string, string>;
  onSave: (entry: Entry) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() => ({ ...presets, ...initial?.values }));
  // Evidence is no longer added here; keep whatever the entry already has.
  const evidence = initial?.evidence ?? null;
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const formId = `ef-${useId().replace(/:/g, '')}`;

  // The form opens inside the list, where it was clicked: bring it into view.
  useEffect(() => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const visible = spec.fields.filter((f) => !f.hiddenWhen?.(values));

  const set = (key: string, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((e) => omit(e, key));
  };

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    for (const f of visible) {
      if (f.required && !values[f.key]?.trim()) e[f.key] = `Please add ${f.label.toLowerCase()}.`;
    }
    return { ...spec.validate?.(values, evidence), ...e };
  }

  function submit(ev: React.FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      document.getElementById(`${formId}-${first}`)?.focus();
      return;
    }
    // Drop values for hidden fields (e.g. End when "currently working here").
    const clean: Record<string, string> = {};
    for (const f of visible) {
      const v = values[f.key]?.trim();
      if (v) clean[f.key] = v;
    }
    onSave({ id: initial?.id ?? newId(), values: clean, evidence });
  }

  const aria = (key: string) => (errors[key] ? { 'aria-invalid': true as const, 'aria-describedby': `${formId}-${key}-error` } : {});

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-1.5">
        <h2 className="text-sm font-bold leading-tight">{initial ? `Edit ${spec.noun}` : `Add ${spec.noun}`}</h2>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Close"
          className="flex h-6 w-6 items-center justify-center rounded-full border border-border text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>

      <div className="space-y-2.5 p-3">
        {/* Details */}
        <div className="space-y-1.5">
          {visible.map((f) => {
            const id = `${formId}-${f.key}`;
            const value = values[f.key] ?? '';

            if (f.kind === 'checkbox') {
              return (
                <div key={f.key} className="pl-[8.75rem] text-xs [&_input]:h-4 [&_input]:w-4">
                  <CheckboxRow id={id} checked={value === 'true'} onChange={(c) => set(f.key, c ? 'true' : '')}>
                    {f.label}
                  </CheckboxRow>
                </div>
              );
            }

            return (
              <Row
                key={f.key}
                id={id}
                label={f.label}
                required={f.required}
                error={errors[f.key]}
                hint={f.hint}
                top={f.kind === 'textarea'}
              >
                {f.kind === 'select' ? (
                  <SelectInput id={id} value={value} onChange={(e) => set(f.key, e.target.value)} className={COMPACT} {...aria(f.key)}>
                    <option value="">Select…</option>
                    {f.options?.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </SelectInput>
                ) : f.kind === 'textarea' ? (
                  <textarea
                    id={id}
                    rows={3}
                    value={value}
                    placeholder={f.placeholder}
                    onChange={(e) => set(f.key, e.target.value)}
                    className="w-full rounded-lg border border-input bg-card px-3 py-1 text-xs text-foreground placeholder:text-muted-foreground/80 focus:border-[hsl(var(--cv-primary))] focus:outline-none focus:ring-2 focus:ring-[hsl(var(--cv-primary)/0.25)] aria-[invalid=true]:border-rose-500"
                    {...aria(f.key)}
                  />
                ) : (
                  <TextInput
                    id={id}
                    type={f.kind === 'year' || f.kind === 'number' ? 'number' : f.kind === 'month' ? 'month' : 'text'}
                    inputMode={f.kind === 'year' || f.kind === 'number' ? 'numeric' : f.kind === 'url' ? 'url' : undefined}
                    min={f.kind === 'number' ? 0 : undefined}
                    placeholder={f.placeholder ?? (f.kind === 'year' ? 'YYYY' : f.kind === 'month' ? 'YYYY-MM' : undefined)}
                    value={value}
                    onChange={(e) => set(f.key, e.target.value)}
                    className={COMPACT}
                    {...aria(f.key)}
                  />
                )}
              </Row>
            );
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-3 py-1.5">
        <div>
          {onDelete &&
            (confirmDelete ? (
              <span className="flex flex-wrap items-center gap-2 text-xs">
                <span>Delete this {spec.noun.toLowerCase()}?</span>
                <button type="button" onClick={onDelete} className={cn(PILL, 'bg-rose-600 text-white hover:brightness-110')}>
                  Yes, delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className={cn(PILL, 'border border-border bg-card hover:bg-muted')}
                >
                  Keep it
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className={cn(PILL, 'text-rose-600 hover:bg-rose-50 dark:text-rose-300 dark:hover:bg-rose-500/10')}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                Delete
              </button>
            ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={onCancel} className={cn(PILL, 'border border-border bg-card px-4 hover:bg-muted')}>
            Cancel
          </button>
          <button type="submit" className={cn(PILL, 'bg-[hsl(var(--cv-cta))] px-4 text-white shadow-sm hover:brightness-110')}>
            <Check className="h-3.5 w-3.5" aria-hidden />
            {initial ? 'Save changes' : `Add ${spec.noun.toLowerCase()}`}
          </button>
        </div>
      </div>
    </form>
  );
}
