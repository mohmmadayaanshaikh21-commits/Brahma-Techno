
import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  FolderPlus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { CategoryItem, Product } from '../../types';
import { countProductsInCategory } from '../../utils/catalog';
import { formatShortDate } from '../../utils/formatters';

interface CategoriesSectionProps {
  categories: CategoryItem[];
  products: Product[];
  onAddCategory: (input: {
    name: string;
    description: string;
  }) => Promise<{
    ok: boolean;
    error?: string;
  }>;
  onUpdateCategory: (
    id: string,
    input: { name: string; description: string }
  ) => Promise<{
    ok: boolean;
    error?: string;
  }>;
  onDeleteCategory: (id: string) => Promise<{
    ok: boolean;
    error?: string;
  }>;
}

export function CategoriesSection({
  categories,
  products,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
}: CategoriesSectionProps) {
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isAdding) return;

    setIsAdding(true);
    setAddError(null);

    try {
      const res = await onAddCategory({
        name: newName,
        description: newDescription,
      });

      if (!res.ok) {
        setAddError(res.error ?? 'Unable to add category.');
        return;
      }

      setNewName('');
      setNewDescription('');
      setAddError(null);
    } catch {
      setAddError('Something went wrong while adding the category.');
    } finally {
      setIsAdding(false);
    }
  };

  const startEdit = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditDescription(cat.description);
    setEditError(null);
    setDeleteWarning(null);
  };

  const saveEdit = async (id: string) => {
    if (isSavingEdit) return;

    setIsSavingEdit(true);
    setEditError(null);

    try {
      const res = await onUpdateCategory(id, {
        name: editName,
        description: editDescription,
      });

      if (!res.ok) {
        setEditError(res.error ?? 'Unable to update category.');
        return;
      }

      setEditingId(null);
      setEditError(null);
    } catch {
      setEditError('Something went wrong while updating the category.');
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteAttempt = (
    cat: CategoryItem,
    assignedCount: number
  ) => {
    if (assignedCount > 0) {
      setDeleteWarning(
        `Cannot delete "${cat.name}" because ${assignedCount} product(s) are assigned to it. Reassign or delete those products first.`
      );
      setConfirmDeleteId(null);
      return;
    }

    setDeleteWarning(null);
    setConfirmDeleteId(cat.id);
  };

  const confirmDelete = async (id: string) => {
    if (isDeleting) return;

    setIsDeleting(true);
    setDeleteWarning(null);

    try {
      const res = await onDeleteCategory(id);

      if (!res.ok) {
        setDeleteWarning(res.error ?? 'Unable to delete category.');
        return;
      }

      setConfirmDeleteId(null);
    } catch {
      setDeleteWarning('Something went wrong while deleting the category.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Category List */}
      <section className="lg:col-span-8 space-y-4">
        {deleteWarning && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-950 flex items-start justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="w-4 h-4 text-amber-700 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{deleteWarning}</span>
            </div>

            <button
              type="button"
              onClick={() => setDeleteWarning(null)}
              aria-label="Dismiss category warning"
              className="text-amber-700 hover:text-amber-950 p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-display font-bold text-[#0B1528]">
              All Product Categories ({categories.length})
            </h2>
          </div>

          {categories.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No categories defined yet. Add your first category using the form.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {categories.map((cat) => {
                const assignedCount = countProductsInCategory(
                  products,
                  cat.name
                );

                const isEditingThis = editingId === cat.id;

                return (
                  <div
                    key={cat.id}
                    className="p-5 hover:bg-slate-50/50"
                  >
                    {isEditingThis ? (
                      <div className="space-y-3">
                        {editError && (
                          <p
                            role="alert"
                            className="text-xs text-red-600"
                          >
                            {editError}
                          </p>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label
                              htmlFor={`edit-cat-name-${cat.id}`}
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Category Name
                            </label>

                            <input
                              id={`edit-cat-name-${cat.id}`}
                              type="text"
                              value={editName}
                              onChange={(e) =>
                                setEditName(e.target.value)
                              }
                              disabled={isSavingEdit}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB] disabled:opacity-60"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor={`edit-cat-desc-${cat.id}`}
                              className="block text-xs font-semibold text-slate-700 mb-1"
                            >
                              Description
                            </label>

                            <input
                              id={`edit-cat-desc-${cat.id}`}
                              type="text"
                              value={editDescription}
                              onChange={(e) =>
                                setEditDescription(e.target.value)
                              }
                              disabled={isSavingEdit}
                              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB] disabled:opacity-60"
                            />
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void saveEdit(cat.id)}
                            disabled={isSavingEdit}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              {isSavingEdit ? 'Saving...' : 'Save'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setEditError(null);
                            }}
                            disabled={isSavingEdit}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer disabled:opacity-60"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="font-display font-semibold text-[#0F172A]">
                              {cat.name}
                            </h3>

                            <span className="text-xs font-mono tabular-nums text-slate-500">
                              · {assignedCount} product
                              {assignedCount === 1 ? '' : 's'}
                            </span>
                          </div>

                          {cat.description && (
                            <p className="text-xs sm:text-sm text-slate-600">
                              {cat.description}
                            </p>
                          )}

                          <div className="text-[11px] text-slate-400">
                            Updated {formatShortDate(cat.updatedAt)}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {confirmDeleteId === cat.id ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void confirmDelete(cat.id)}
                                disabled={isDeleting}
                                aria-label={`Confirm delete category ${cat.name}`}
                                className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                              </button>

                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                disabled={isDeleting}
                                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg cursor-pointer disabled:opacity-60"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => startEdit(cat)}
                                aria-label={`Edit category ${cat.name}`}
                                className="p-2 text-slate-600 hover:text-[#2563EB] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteAttempt(
                                    cat,
                                    assignedCount
                                  )
                                }
                                aria-label={`Delete category ${cat.name}`}
                                className={`p-2 rounded-lg transition-colors cursor-pointer ${
                                  assignedCount > 0
                                    ? 'text-slate-300 hover:text-amber-600 hover:bg-amber-50'
                                    : 'text-slate-500 hover:text-red-600 hover:bg-red-50'
                                }`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Add New Category Card */}
      <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <FolderPlus
            className="w-4 h-4 text-[#2563EB]"
            aria-hidden="true"
          />

          <h2 className="text-base font-display font-bold text-[#0B1528]">
            Add New Category
          </h2>
        </div>

        <form
          onSubmit={(e) => void handleAdd(e)}
          noValidate
          className="space-y-4"
        >
          {addError && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
            >
              {addError}
            </div>
          )}

          <div>
            <label
              htmlFor="new-category-name"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Category Name <span className="text-red-600">*</span>
            </label>

            <input
              id="new-category-name"
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (addError) setAddError(null);
              }}
              disabled={isAdding}
              placeholder="e.g. Workstations"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB] disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="new-category-desc"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Description
            </label>

            <textarea
              id="new-category-desc"
              rows={3}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              disabled={isAdding}
              placeholder="Brief summary of products in this category..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB] disabled:opacity-60"
            />
          </div>

          <button
            type="submit"
            disabled={isAdding}
            className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1528] hover:bg-[#162744] rounded-lg transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isAdding ? 'Adding...' : 'Add Category'}
          </button>
        </form>
      </section>
    </div>
  );
}
