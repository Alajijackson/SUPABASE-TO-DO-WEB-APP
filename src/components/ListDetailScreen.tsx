import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import type { TodoItem } from '@/lib/types';
import {
  ArrowLeft,
  Check,
  CheckSquare,
  Loader2,
  Pencil,
  Plus,
  Square,
  Trash2,
  X,
} from 'lucide-react';

export function ListDetailScreen() {
  const { listId } = useParams<{ listId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [listName, setListName] = useState<string | null>(null);
  const [items, setItems] = useState<TodoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !listId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      const [listRes, itemsRes] = await Promise.all([
        supabase
          .from('lists')
          .select('id, name')
          .eq('id', listId)
          .maybeSingle(),
        supabase
          .from('items')
          .select('id, list_id, title, is_done, created_at')
          .eq('list_id', listId)
          .order('is_done', { ascending: true })
          .order('created_at', { ascending: true }),
      ]);
      if (cancelled) return;
      if (listRes.error || !listRes.data) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      if (itemsRes.error) {
        setError('Could not load the items in this list.');
      } else {
        setItems(itemsRes.data ?? []);
      }
      setListName(listRes.data.name);
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user, listId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!newTitle.trim()) {
      setError('Please enter what you need to do.');
      return;
    }
    if (!listId) return;
    setBusy(true);
    const { data, error: err } = await supabase
      .from('items')
      .insert({ list_id: listId, title: newTitle.trim() })
      .select('id, list_id, title, is_done, created_at')
      .maybeSingle();
    setBusy(false);
    if (err || !data) {
      setError('Could not add the item. Please try again.');
      return;
    }
    setItems((prev) => [...prev, data]);
    setNewTitle('');
  };

  const toggleDone = async (item: TodoItem) => {
    const next = !item.is_done;
    setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, is_done: next } : i)));
    const { error: err } = await supabase
      .from('items')
      .update({ is_done: next })
      .eq('id', item.id);
    if (err) {
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, is_done: !next } : i)));
      setError('Could not update the item. Please try again.');
    }
  };

  const startEdit = (item: TodoItem) => {
    setEditingId(item.id);
    setEditValue(item.title);
    setConfirmDeleteId(null);
  };

  const submitEdit = async () => {
    if (!editingId) return;
    const trimmed = editValue.trim();
    if (!trimmed) {
      setError('Item text cannot be empty.');
      return;
    }
    setError(null);
    const { error: err } = await supabase
      .from('items')
      .update({ title: trimmed })
      .eq('id', editingId);
    if (err) {
      setError('Could not update the item. Please try again.');
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === editingId ? { ...i, title: trimmed } : i)),
    );
    setEditingId(null);
  };

  const deleteItem = async (id: string) => {
    const { error: err } = await supabase.from('items').delete().eq('id', id);
    if (err) {
      setError('Could not delete the item. Please try again.');
      setConfirmDeleteId(null);
      return;
    }
    setItems((prev) => prev.filter((i) => i.id !== id));
    setConfirmDeleteId(null);
  };

  const openCount = items.filter((i) => !i.is_done).length;

  if (notFound) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 gap-4">
        <p className="text-slate-600 text-[15px]">This list doesn&apos;t exist.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="rounded-lg bg-emerald-600 px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-emerald-700 transition"
        >
          Back to my lists
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition shrink-0"
            aria-label="Back to my lists"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight truncate">
              {loading ? '…' : listName}
            </h1>
            {!loading && (
              <p className="text-sm text-slate-500">
                {openCount === 0
                  ? 'All done'
                  : `${openCount} open item${openCount === 1 ? '' : 's'}`}
              </p>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <form onSubmit={handleAdd} className="mb-6">
          <div className="flex gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Add an item…"
              className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3.5 py-2.5 text-[15px] text-slate-900 placeholder:text-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition"
            />
            <button
              type="submit"
              disabled={busy}
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-[15px] font-semibold text-white hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition shrink-0"
            >
              <Plus className="w-4.5 h-4.5" />
              <span className="hidden sm:inline">Add</span>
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
        ) : items.length === 0 ? (
          <div className="text-center py-16">
            <CheckSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-500 text-[15px]">
              Nothing here yet. Add your first item above.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {items.map((item) => {
              if (editingId === item.id) {
                return (
                  <li
                    key={item.id}
                    className="bg-white rounded-xl border border-emerald-300 shadow-sm p-3"
                  >
                    <div className="flex gap-2">
                      <input
                        type="text"
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void submitEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        className="flex-1 min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-[15px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => void submitEdit()}
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-700 transition"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-lg px-2 py-2 text-slate-500 hover:bg-slate-100 transition"
                        aria-label="Cancel editing"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </li>
                );
              }
              if (confirmDeleteId === item.id) {
                return (
                  <li
                    key={item.id}
                    className="bg-red-50 rounded-xl border border-red-200 p-3"
                  >
                    <p className="text-sm text-red-800 font-medium mb-3">
                      Delete “{item.title}”? This cannot be undone.
                    </p>
                    <div className="flex gap-2 justify-end">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-red-100 transition"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteItem(item.id)}
                        className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-700 transition"
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                );
              }
              return (
                <li
                  key={item.id}
                  className={`group flex items-center gap-3 bg-white rounded-xl border shadow-sm px-4 py-3.5 transition ${
                    item.is_done
                      ? 'border-slate-100 bg-slate-50/80'
                      : 'border-slate-200 hover:border-slate-300 hover:shadow'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void toggleDone(item)}
                    className="shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-full"
                    aria-label={item.is_done ? 'Mark as not done' : 'Mark as done'}
                  >
                    {item.is_done ? (
                      <span className="block w-6 h-6 rounded-full bg-emerald-600 flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" strokeWidth={3} />
                      </span>
                    ) : (
                      <Square className="w-6 h-6 text-slate-300 hover:text-emerald-500 transition" strokeWidth={2} />
                    )}
                  </button>
                  <span
                    className={`flex-1 min-w-0 text-[15px] transition ${
                      item.is_done
                        ? 'text-slate-400 line-through'
                        : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </span>
                  <div className="flex items-center shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => startEdit(item)}
                      className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                      aria-label={`Edit ${item.title}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDeleteId(item.id);
                        setEditingId(null);
                        setError(null);
                      }}
                      className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
