import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { TodoList, ListItemRow } from '@/lib/types';
import { CheckSquare, ListPlus, LogOut, Trash2, Pencil, X, ChevronRight, Loader2 } from 'lucide-react';

export function ListsScreen() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [lists, setLists] = useState<TodoList[]>([]);
  const [openCounts, setOpenCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      const { data, error: err } = await supabase
        .from('lists')
        .select('id, name, created_at, items(is_done)')
        .order('created_at', { ascending: true });
      if (cancelled) return;
      if (err) {
        setError('Could not load your lists. Please try again.');
        setLoading(false);
        return;
      }
      const rows = (data ?? []) as unknown as ListItemRow[];
      setLists(rows.map((r) => ({ id: r.id, name: r.name, created_at: r.created_at })));
      setOpenCounts(
        Object.fromEntries(
          rows.map((r) => [r.id, (r.items ?? []).filter((i) => !i.is_done).length]),
        ),
      );
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newName.trim()) {
      setError('Please enter a name for the new list.');
      return;
    }
    setBusy(true);
    const { data, error: err } = await supabase
      .from('lists')
      .insert({ name: newName.trim() })
      .select('id, name, created_at')
      .maybeSingle();
    setBusy(false);
    if (err || !data) {
      setError('Could not create the list. Please try again.');
      return;
    }
    setLists((prev) => [...prev, data]);
    setOpenCounts((prev) => ({ ...prev, [data.id]: 0 }));
    setNewName('');
  };

  const startRename = (list: TodoList) => {
    setRenamingId(list.id);
    setRenameValue(list.name);
    setConfirmDeleteId(null);
  };

  const submitRename = async () => {
    if (!renamingId) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      setError('List name cannot be empty.');
      return;
    }
    setError(null);
    const { error: err } = await supabase
      .from('lists')
      .update({ name: trimmed })
      .eq('id', renamingId);
    if (err) {
      setError('Could not rename the list. Please try again.');
      return;
    }
    setLists((prev) =>
      prev.map((l) => (l.id === renamingId ? { ...l, name: trimmed } : l)),
    );
    setRenamingId(null);
  };

  const requestDelete = (list: TodoList) => {
    setConfirmDeleteId(list.id);
    setRenamingId(null);
    setError(null);
  };

  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    setBusy(true);
    const { error: err } = await supabase
      .from('lists')
      .delete()
      .eq('id', confirmDeleteId);
    setBusy(false);
    if (err) {
      setError('Could not delete the list. Please try again.');
      setConfirmDeleteId(null);
      return;
    }
    setLists((prev) => prev.filter((l) => l.id !== confirmDeleteId));
    setConfirmDeleteId(null);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0">
              <CheckSquare className="w-5 h-5 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-lg font-bold text-slate-900 tracking-tight truncate">
              My Lists
            </span>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <form onSubmit={handleCreate} className="mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New list name…"
              className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition"
            />
            <button
              type="submit"
              disabled={busy}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition shrink-0"
            >
              <ListPlus className="w-4.5 h-4.5" />
              <span className="hidden sm:inline">Add list</span>
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-2 text-sm text-red-600">
              {error}
            </p>
          )}
        </form>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : lists.length === 0 ? (
          <div className="text-center py-16">
            <ListPlus className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 text-[15px]">
              You have no lists yet. Create your first one above.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {lists.map((list) => {
              const open = openCounts[list.id] ?? 0;
              if (renamingId === list.id) {
                return (
                  <li
                    key={list.id}
                    className="bg-white rounded-xl border border-emerald-300 shadow-sm p-3"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void submitRename();
                          if (e.key === 'Escape') setRenamingId(null);
                        }}
                        className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-[15px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => void submitRename()}
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingId(null)}
                        className="rounded-lg px-2 py-2 text-slate-500 hover:bg-slate-100 transition"
                        aria-label="Cancel renaming"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </li>
                );
              }
              if (confirmDeleteId === list.id) {
                return (
                  <li
                    key={list.id}
                    className="bg-red-50 rounded-xl border border-red-200 p-3"
                  >
                    <p className="text-sm text-red-800 font-medium mb-3">
                      Delete “{list.name}” and all its items? This cannot be undone.
                    </p>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={busy}
                        className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-red-100 transition disabled:opacity-60"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void confirmDelete()}
                        disabled={busy}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 transition disabled:opacity-60"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                );
              }
              return (
                <li key={list.id}>
                  <div className="group bg-white rounded-xl border border-slate-200 shadow-sm hover:border-slate-300 hover:shadow transition">
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => navigate(`/list/${list.id}`)}
                        className="flex-1 min-w-0 flex items-center justify-between gap-3 px-4 py-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-xl"
                      >
                        <span className="min-w-0">
                          <span className="block text-[15px] font-semibold text-slate-900 truncate">
                            {list.name}
                          </span>
                          <span className="block text-sm text-slate-500 mt-0.5">
                            {open === 0 ? 'All done' : `${open} open item${open === 1 ? '' : 's'}`}
                          </span>
                        </span>
                        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                      </button>
                      <div className="flex items-center pr-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => startRename(list)}
                          className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                          aria-label={`Rename ${list.name}`}
                        >
                          <Pencil className="w-4.5 h-4.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => requestDelete(list)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                          aria-label={`Delete ${list.name}`}
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </div>
  );
}
