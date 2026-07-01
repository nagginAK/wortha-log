'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

// ─── Types ───────────────────────────────────────────────────────────────────

type Tab = 'checks' | 'temps' | 'receiving' | 'shrink' | 'notes';
type Quality = 'good' | 'fair' | 'refused';

interface TempLog {
  walkIn: string;
  case1: string;
  case2: string;
  floral: string;
  time: string;
}

interface ReceivingEntry {
  id: string;
  vendor: string;
  items: string;
  qty: string;
  temp: string;
  quality: Quality;
  notes: string;
  time: string;
}

interface ShrinkEntry {
  id: string;
  item: string;
  reason: string;
  qty: string;
  value: string;
  time: string;
}

interface DayLog {
  checks: Record<string, boolean>;
  temps: TempLog;
  receiving: ReceivingEntry[];
  shrink: ShrinkEntry[];
  notes: string;
  signedOff: boolean;
  signedOffAt: string;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const CHECKS = [
  { id: 'coolerTemp', label: 'Walk-in cooler at temp' },
  { id: 'caseTemp', label: 'Produce cases at temp' },
  { id: 'floralTemp', label: 'Floral cooler at temp' },
  { id: 'stocked', label: 'All displays fully stocked' },
  { id: 'rotation', label: 'Rotation & code dates checked' },
  { id: 'misting', label: 'Misting system operational' },
  { id: 'floors', label: 'Floors & drains clean' },
  { id: 'labels', label: 'Price labels accurate' },
  { id: 'signage', label: 'Signage in place' },
];

const SHRINK_REASONS = ['Expired', 'Damaged', 'Organic Loss', 'Overstock', 'Quality Reject', 'Other'];

const defaultLog = (): DayLog => ({
  checks: {},
  temps: { walkIn: '', case1: '', case2: '', floral: '', time: '' },
  receiving: [],
  shrink: [],
  notes: '',
  signedOff: false,
  signedOffAt: '',
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso: string) {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

function nowTime() {
  return new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function uid() {
  return Math.random().toString(36).slice(2, 9);
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-mono tracking-[0.25em] uppercase text-zinc-500 mb-3">
      {children}
    </p>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-zinc-900 rounded-2xl p-4 ${className}`}>
      {children}
    </div>
  );
}

// ─── Tab: Checks ─────────────────────────────────────────────────────────────

function ChecksTab({ log, save }: { log: DayLog; save: (l: DayLog) => void }) {
  const done = CHECKS.filter((c) => log.checks[c.id]).length;

  const toggle = (id: string) => {
    save({ ...log, checks: { ...log.checks, [id]: !log.checks[id] } });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <SectionLabel>Morning Walkthrough</SectionLabel>
        <span className="text-xs font-mono text-zinc-500">
          {done}/{CHECKS.length}
        </span>
      </div>

      <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-green-500 rounded-full transition-all duration-300"
          style={{ width: `${(done / CHECKS.length) * 100}%` }}
        />
      </div>

      <Card className="p-0 overflow-hidden">
        {CHECKS.map((check, i) => (
          <button
            key={check.id}
            onClick={() => toggle(check.id)}
            className={`w-full flex items-center gap-4 px-4 py-4 text-left transition-colors ${
              i < CHECKS.length - 1 ? 'border-b border-zinc-800' : ''
            } ${log.checks[check.id] ? 'bg-green-500/5' : 'hover:bg-zinc-800/40'}`}
          >
            <div className={`w-5 h-5 rounded-md flex-shrink-0 flex items-center justify-center transition-colors ${
              log.checks[check.id] ? 'bg-green-500' : 'bg-zinc-800 border border-zinc-700'
            }`}>
              {log.checks[check.id] && (
                <svg className="w-3 h-3 text-black" fill="none" viewBox="0 0 12 12" stroke="currentColor" strokeWidth={2.5}>
                  <path d="M2 6l3 3 5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <span className={`text-sm ${log.checks[check.id] ? 'text-zinc-400 line-through' : 'text-zinc-100'}`}>
              {check.label}
            </span>
          </button>
        ))}
      </Card>

      {done === CHECKS.length && (
        <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3">
          <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
          <p className="text-sm text-green-400">All checks complete</p>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Temps ──────────────────────────────────────────────────────────────

function TempsTab({ log, save }: { log: DayLog; save: (l: DayLog) => void }) {
  const [draft, setDraft] = useState<TempLog>(log.temps);
  const [saved, setSaved] = useState(false);

  useEffect(() => { setDraft(log.temps); }, [log.temps]);

  const handleSave = () => {
    const updated = { ...draft, time: draft.time || nowTime() };
    save({ ...log, temps: updated });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const fields: { key: keyof TempLog; label: string; placeholder: string }[] = [
    { key: 'walkIn', label: 'Walk-in Cooler', placeholder: '34–38 °F' },
    { key: 'case1', label: 'Produce Case 1', placeholder: '35–40 °F' },
    { key: 'case2', label: 'Produce Case 2', placeholder: '35–40 °F' },
    { key: 'floral', label: 'Floral Cooler', placeholder: '34–38 °F' },
  ];

  return (
    <div className="space-y-4">
      <SectionLabel>Temperature Log</SectionLabel>

      <Card className="space-y-4">
        {fields.map(({ key, label, placeholder }) => (
          <div key={key}>
            <label className="block text-[10px] font-mono tracking-widest uppercase text-zinc-500 mb-1.5">
              {label}
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={draft[key]}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                placeholder={placeholder}
                className="flex-1 bg-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:ring-1 focus:ring-green-500/50"
              />
              <span className="text-zinc-600 text-sm">°F</span>
            </div>
          </div>
        ))}

        <div>
          <label className="block text-[10px] font-mono tracking-widest uppercase text-zinc-500 mb-1.5">
            Time of Reading
          </label>
          <input
            type="text"
            value={draft.time}
            onChange={(e) => setDraft({ ...draft, time: e.target.value })}
            placeholder={nowTime()}
            className="w-full bg-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:ring-1 focus:ring-green-500/50"
          />
        </div>

        <button
          onClick={handleSave}
          className={`w-full py-3 rounded-xl text-sm font-medium transition-colors ${
            saved
              ? 'bg-green-500/20 text-green-400'
              : 'bg-green-500 text-black hover:bg-green-400'
          }`}
        >
          {saved ? '✓ Saved' : 'Save Temps'}
        </button>
      </Card>

      {log.temps.time && (
        <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />
          <p className="text-xs text-zinc-400">Last logged at {log.temps.time}</p>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Receiving ──────────────────────────────────────────────────────────

const emptyReceiving = (): Partial<ReceivingEntry> => ({
  vendor: '', items: '', qty: '', temp: '', quality: 'good', notes: '',
});

function ReceivingTab({ log, save }: { log: DayLog; save: (l: DayLog) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<Partial<ReceivingEntry>>(emptyReceiving());

  const addEntry = () => {
    if (!draft.vendor || !draft.items) return;
    const entry: ReceivingEntry = {
      id: uid(),
      vendor: draft.vendor!,
      items: draft.items!,
      qty: draft.qty || '',
      temp: draft.temp || '',
      quality: (draft.quality as Quality) || 'good',
      notes: draft.notes || '',
      time: nowTime(),
    };
    save({ ...log, receiving: [...log.receiving, entry] });
    setDraft(emptyReceiving());
    setShowForm(false);
  };

  const removeEntry = (id: string) => {
    save({ ...log, receiving: log.receiving.filter((e) => e.id !== id) });
  };

  const qualityBadge = (q: Quality) => {
    const map: Record<Quality, string> = {
      good: 'bg-green-500/15 text-green-400',
      fair: 'bg-yellow-500/15 text-yellow-400',
      refused: 'bg-red-500/15 text-red-400',
    };
    return map[q];
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <SectionLabel>Receiving Log</SectionLabel>
        <span className="text-xs font-mono text-zinc-500">{log.receiving.length} entries</span>
      </div>

      {showForm ? (
        <Card className="space-y-3">
          <p className="text-xs font-mono tracking-widest uppercase text-zinc-500">New Entry</p>
          {[
            { key: 'vendor', label: 'Vendor', placeholder: 'Vendor name', required: true },
            { key: 'items', label: 'Items Received', placeholder: 'e.g. Bananas, Tomatoes', required: true },
            { key: 'qty', label: 'Quantity', placeholder: 'e.g. 4 cases, 80 lbs', required: false },
            { key: 'temp', label: 'Receiving Temp (°F)', placeholder: 'Optional', required: false },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="block text-[10px] font-mono tracking-widest uppercase text-zinc-600 mb-1">
                {label}
              </label>
              <input
                type="text"
                value={(draft as Record<string, string>)[key] || ''}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                placeholder={placeholder}
                className="w-full bg-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:ring-1 focus:ring-green-500/50"
              />
            </div>
          ))}

          <div>
            <label className="block text-[10px] font-mono tracking-widest uppercase text-zinc-600 mb-1">
              Quality
            </label>
            <div className="flex gap-2">
              {(['good', 'fair', 'refused'] as Quality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => setDraft({ ...draft, quality: q })}
                  className={`flex-1 py-2 rounded-lg text-xs font-medium capitalize transition-colors ${
                    draft.quality === q
                      ? q === 'good' ? 'bg-green-500 text-black'
                      : q === 'fair' ? 'bg-yellow-500 text-black'
                      : 'bg-red-500 text-white'
                      : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-mono tracking-widest uppercase text-zinc-600 mb-1">
              Notes
            </label>
            <input
              type="text"
              value={draft.notes || ''}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              placeholder="Optional"
              className="w-full bg-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:ring-1 focus:ring-green-500/50"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={() => { setShowForm(false); setDraft(emptyReceiving()); }}
              className="flex-1 py-2.5 rounded-xl text-sm text-zinc-400 bg-zinc-800 hover:bg-zinc-700"
            >
              Cancel
            </button>
            <button
              onClick={addEntry}
              disabled={!draft.vendor || !draft.items}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-green-500 text-black hover:bg-green-400 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Add Entry
            </button>
          </div>
        </Card>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-zinc-700 text-sm text-zinc-400 hover:border-green-500/50 hover:text-green-400 transition-colors"
        >
          <span className="text-lg leading-none">+</span> Add Entry
        </button>
      )}

      {log.receiving.length === 0 && !showForm && (
        <p className="text-center text-sm text-zinc-600 py-6">No entries yet</p>
      )}

      {log.receiving.map((entry) => (
        <Card key={entry.id}>
          <div className="flex items-start justify-between mb-2">
            <div>
              <p className="text-sm font-medium text-zinc-100">{entry.vendor}</p>
              <p className="text-xs text-zinc-500 mt-0.5">{entry.time}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full ${qualityBadge(entry.quality)}`}>
                {entry.quality}
              </span>
              <button
                onClick={() => removeEntry(entry.id)}
                className="text-zinc-700 hover:text-red-400 transition-colors text-lg leading-none"
              >
                ×
              </button>
            </div>
          </div>
          <p className="text-sm text-zinc-300">{entry.items}</p>
          {entry.qty && <p className="text-xs text-zinc-500 mt-1">Qty: {entry.qty}</p>}
          {entry.temp && <p className="text-xs text-zinc-500">Temp: {entry.temp}°F</p>}
          {entry.notes && <p className="text-xs text-zinc-500 mt-1 italic">{entry.notes}</p>}
        </Card>
      ))}
    </div>
  );
}

// ─── Tab: Shrink ─────────────────────────────────────────────────────────────

const emptyShrink = (): Partial<ShrinkEntry> => ({
  item: '', reason: 'Expired', qty: '', value: '',
});

function ShrinkTab({ log, save }: { log: DayLog; save: (l: DayLog) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<Partial<ShrinkEntry>>(emptyShrink());

  const addEntry = () => {
    if (!draft.item || !draft.reason) return;
    const entry: ShrinkEntry = {
      id: uid(),
      item: draft.item!,
      reason: draft.reason!,
      qty: draft.qty || '',
      value: draft.value || '',
      time: nowTime(),
    };
    save({ ...log, shrink: [...log.shrink, entry] });
    setDraft(emptyShrink());
    setShowForm(false);
  };

  const removeEntry = (id: string) => {
    save({ ...log, shrink: log.shrink.filter((e) => e.id !== id) });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <SectionLabel>Shrink / Waste Log</SectionLabel>
        <span className="text-xs font-mono text-zinc-500">{log.shrink.length} entries</span>
      </div>

      {showForm ? (
        <Card className="space-y-3">
          <p className="text-xs font-mono tracking-widest uppercase text-zinc-500">New Entry</p>
          <div>
            <label className="block text-[10px] font-mono tracking-widest uppercase text-zinc-600 mb-1">Item</label>
            <input
              type="text"
              value={draft.item || ''}
              onChange={(e) => setDraft({ ...draft, item: e.target.value })}
              placeholder="Item name"
              className="w-full bg-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:ring-1 focus:ring-green-500/50"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono tracking-widest uppercase text-zinc-600 mb-1">Reason</label>
            <div className="flex flex-wrap gap-2">
              {SHRINK_REASONS.map((r) => (
                <button
                  key={r}
                  onClick={() => setDraft({ ...draft, reason: r })}
                  className={`px-3 py-1.5 rounded-lg text-xs transition-colors ${
                    draft.reason === r
                      ? 'bg-red-500/80 text-white'
                      : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-mono tracking-widest uppercase text-zinc-600 mb-1">Qty / Weight</label>
              <input
                type="text"
                value={draft.qty || ''}
                onChange={(e) => setDraft({ ...draft, qty: e.target.value })}
                placeholder="e.g. 3 lbs"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:ring-1 focus:ring-green-500/50"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono tracking-widest uppercase text-zinc-600 mb-1">Est. Value</label>
              <input
                type="text"
                value={draft.value || ''}
                onChange={(e) => setDraft({ ...draft, value: e.target.value })}
                placeholder="$0.00"
                className="w-full bg-zinc-800 rounded-lg px-3 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:ring-1 focus:ring-green-500/50"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              onClick={() => { setShowForm(false); setDraft(emptyShrink()); }}
              className="flex-1 py-2.5 rounded-xl text-sm text-zinc-400 bg-zinc-800 hover:bg-zinc-700"
            >
              Cancel
            </button>
            <button
              onClick={addEntry}
              disabled={!draft.item}
              className="flex-1 py-2.5 rounded-xl text-sm font-medium bg-red-500/80 text-white hover:bg-red-500 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Add Entry
            </button>
          </div>
        </Card>
      ) : (
        <button
          onClick={() => setShowForm(true)}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-dashed border-zinc-700 text-sm text-zinc-400 hover:border-red-500/50 hover:text-red-400 transition-colors"
        >
          <span className="text-lg leading-none">+</span> Add Entry
        </button>
      )}

      {log.shrink.length === 0 && !showForm && (
        <p className="text-center text-sm text-zinc-600 py-6">No entries yet</p>
      )}

      {log.shrink.map((entry) => (
        <Card key={entry.id}>
          <div className="flex items-start justify-between mb-1">
            <div>
              <p className="text-sm font-medium text-zinc-100">{entry.item}</p>
              <p className="text-xs text-zinc-500">{entry.time}</p>
            </div>
            <button
              onClick={() => removeEntry(entry.id)}
              className="text-zinc-700 hover:text-red-400 transition-colors text-lg leading-none"
            >
              ×
            </button>
          </div>
          <span className="inline-block text-[10px] font-mono tracking-wider uppercase px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 mb-2">
            {entry.reason}
          </span>
          <div className="flex gap-4">
            {entry.qty && <p className="text-xs text-zinc-500">Qty: {entry.qty}</p>}
            {entry.value && <p className="text-xs text-zinc-500">Value: {entry.value}</p>}
          </div>
        </Card>
      ))}
    </div>
  );
}

// ─── Tab: Notes ──────────────────────────────────────────────────────────────

function NotesTab({ log, save }: { log: DayLog; save: (l: DayLog) => void }) {
  const signOff = () => {
    if (log.signedOff) return;
    save({
      ...log,
      signedOff: true,
      signedOffAt: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    });
  };

  const checksComplete = Object.values(log.checks).filter(Boolean).length;

  return (
    <div className="space-y-4">
      <SectionLabel>Department Notes</SectionLabel>

      <textarea
        value={log.notes}
        onChange={(e) => save({ ...log, notes: e.target.value })}
        placeholder="Issues, follow-ups, observations..."
        rows={7}
        className="w-full bg-zinc-900 rounded-2xl px-4 py-4 text-sm text-zinc-100 placeholder:text-zinc-600 outline-none focus:ring-1 focus:ring-green-500/50 resize-none border border-zinc-800"
      />

      <div className="border-t border-zinc-800 pt-4 space-y-3">
        <SectionLabel>Daily Sign-Off</SectionLabel>

        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            { label: 'Checks', value: `${checksComplete}/${CHECKS.length}` },
            { label: 'Receiving', value: log.receiving.length },
            { label: 'Shrink', value: log.shrink.length },
          ].map(({ label, value }) => (
            <div key={label} className="bg-zinc-900 rounded-xl py-3 border border-zinc-800">
              <p className="text-lg font-semibold text-zinc-100">{value}</p>
              <p className="text-[10px] font-mono tracking-widest uppercase text-zinc-600">{label}</p>
            </div>
          ))}
        </div>

        {log.signedOff ? (
          <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-4">
            <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-4 h-4 text-green-400" fill="none" viewBox="0 0 16 16" stroke="currentColor" strokeWidth={2}>
                <path d="M3 8l4 4 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-green-400">Day signed off</p>
              <p className="text-xs text-green-500/60">{log.signedOffAt}</p>
            </div>
          </div>
        ) : (
          <button
            onClick={signOff}
            className="w-full py-4 rounded-2xl bg-green-500 text-black font-semibold text-sm hover:bg-green-400 transition-colors"
          >
            Sign Off Day
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function LogPage() {
  const router = useRouter();
  const [authed, setAuthed] = useState(false);
  const [tab, setTab] = useState<Tab>('checks');
  const [log, setLog] = useState<DayLog>(defaultLog());
  const dateKey = todayKey();

  useEffect(() => {
    if (!sessionStorage.getItem('wortha-auth')) {
      router.replace('/');
      return;
    }
    setAuthed(true);
    const stored = localStorage.getItem(`wortha-log-${dateKey}`);
    if (stored) {
      try { setLog(JSON.parse(stored)); } catch { /* ignore */ }
    }
  }, [router, dateKey]);

  const save = useCallback(
    (updated: DayLog) => {
      setLog(updated);
      localStorage.setItem(`wortha-log-${dateKey}`, JSON.stringify(updated));
    },
    [dateKey]
  );

  if (!authed) return null;

  const tabs: { id: Tab; label: string; short: string }[] = [
    { id: 'checks', label: 'Checks', short: 'Checks' },
    { id: 'temps', label: 'Temps', short: 'Temps' },
    { id: 'receiving', label: 'Receiving', short: 'Rcvg' },
    { id: 'shrink', label: 'Shrink', short: 'Shrink' },
    { id: 'notes', label: 'Notes', short: 'Notes' },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-zinc-950/95 backdrop-blur border-b border-zinc-800/50 px-4 py-3">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <div>
            <p className="text-[10px] font-mono tracking-[0.3em] uppercase text-zinc-600">Wortha</p>
            <p className="text-sm font-semibold text-zinc-100 leading-tight">Log</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-zinc-400">{formatDate(dateKey)}</p>
            {log.signedOff && (
              <span className="text-[10px] font-mono tracking-widest uppercase text-green-400">● Signed Off</span>
            )}
          </div>
        </div>
      </header>

      {/* Tab bar */}
      <nav className="sticky top-[57px] z-10 bg-zinc-950/95 backdrop-blur border-b border-zinc-800/50">
        <div className="flex max-w-lg mx-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 py-3 text-xs font-medium transition-colors ${
                tab === t.id
                  ? 'text-green-400 border-b-2 border-green-500'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {t.short}
            </button>
          ))}
        </div>
      </nav>

      {/* Content */}
      <main className="flex-1 px-4 py-6 max-w-lg mx-auto w-full pb-8">
        {tab === 'checks' && <ChecksTab log={log} save={save} />}
        {tab === 'temps' && <TempsTab log={log} save={save} />}
        {tab === 'receiving' && <ReceivingTab log={log} save={save} />}
        {tab === 'shrink' && <ShrinkTab log={log} save={save} />}
        {tab === 'notes' && <NotesTab log={log} save={save} />}
      </main>
    </div>
  );
}
