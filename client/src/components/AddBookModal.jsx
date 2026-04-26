import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import api from "../api/axios.js";
import LoadingSpinner from "./LoadingSpinner.jsx";

const GENRES = [
  "Fiction",
  "Non-Fiction",
  "Science",
  "Technology",
  "History",
  "Business",
  "Self-Help",
  "Psychology",
  "Biography",
  "Other",
];

function getErrorMessage(err) {
  const d = err.response?.data;
  if (d?.message) return d.message;
  if (d?.errors?.length) return d.errors.map((e) => e.msg || e.message).join(", ");
  return "Something went wrong";
}

export default function AddBookModal({ isOpen, onClose, onSuccess, editBook = null }) {
  const dialogRef = useRef(null);
  const firstFieldRef = useRef(null);
  const [form, setForm] = useState({
    title: "",
    author: "",
    genre: "Fiction",
    isbn: "",
    totalCopies: 1,
    description: "",
    coverUrl: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  const isEdit = Boolean(editBook);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      if (editBook) {
        setForm({
          title: editBook.title || "",
          author: editBook.author || "",
          genre: editBook.genre || "Fiction",
          isbn: editBook.isbn || "",
          totalCopies: editBook.totalCopies ?? 1,
          description: editBook.description || "",
          coverUrl: editBook.coverUrl || "",
        });
      } else {
        setForm({
          title: "",
          author: "",
          genre: "Fiction",
          isbn: "",
          totalCopies: 1,
          description: "",
          coverUrl: "",
        });
      }
      setFieldErrors({});
      setApiError("");
      setTimeout(() => firstFieldRef.current?.focus(), 0);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen, editBook]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        const list = Array.from(focusable).filter((el) => !el.disabled);
        if (list.length === 0) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  const validate = () => {
    const err = {};
    if (!form.title.trim()) err.title = "Title is required";
    if (!form.author.trim()) err.author = "Author is required";
    if (!form.genre) err.genre = "Select a genre";
    const copies = Number(form.totalCopies);
    if (Number.isNaN(copies) || copies < 1) err.totalCopies = "Must be a number ≥ 1";
    setFieldErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    setApiError("");
    const payload = {
      title: form.title.trim(),
      author: form.author.trim(),
      genre: form.genre,
      totalCopies: Number(form.totalCopies),
      description: form.description.trim() || undefined,
      coverUrl: form.coverUrl.trim() || undefined,
    };
    if (form.isbn.trim()) payload.isbn = form.isbn.trim();
    else if (isEdit) payload.isbn = "";

    try {
      if (isEdit) {
        await api.put(`/api/books/${editBook._id}`, payload);
        toast.success("Book updated");
      } else {
        await api.post("/api/books", payload);
        toast.success("Book added");
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={dialogRef}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200/80 bg-white p-6 shadow-card-lg sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-900">
            {isEdit ? "Edit book" : "Add new book"}
          </h2>
          <button
            type="button"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            onClick={onClose}
            aria-label="Close"
          >
            ×
          </button>
        </div>
        {apiError && (
          <p className="mb-3 rounded-lg border border-rose-100 bg-rose-50 p-3 text-sm text-rose-800">
            {apiError}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label-text" htmlFor="modal-title">
              Title
            </label>
            <input
              id="modal-title"
              ref={firstFieldRef}
              className="input-field"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            />
            {fieldErrors.title && (
              <p className="text-xs text-rose-600">{fieldErrors.title}</p>
            )}
          </div>
          <div>
            <label className="label-text" htmlFor="modal-author">
              Author
            </label>
            <input
              id="modal-author"
              className="input-field"
              value={form.author}
              onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
            />
            {fieldErrors.author && (
              <p className="text-xs text-rose-600">{fieldErrors.author}</p>
            )}
          </div>
          <div>
            <label className="label-text" htmlFor="modal-genre">
              Genre
            </label>
            <select
              id="modal-genre"
              className="input-field cursor-pointer"
              value={form.genre}
              onChange={(e) => setForm((f) => ({ ...f, genre: e.target.value }))}
            >
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            {fieldErrors.genre && (
              <p className="text-xs text-rose-600">{fieldErrors.genre}</p>
            )}
          </div>
          <div>
            <label className="label-text" htmlFor="modal-isbn">
              ISBN (optional)
            </label>
            <input
              id="modal-isbn"
              className="input-field"
              value={form.isbn}
              onChange={(e) => setForm((f) => ({ ...f, isbn: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text" htmlFor="modal-copies">
              Total copies
            </label>
            <input
              id="modal-copies"
              type="number"
              min={1}
              className="input-field"
              value={form.totalCopies}
              onChange={(e) =>
                setForm((f) => ({ ...f, totalCopies: e.target.valueAsNumber || 0 }))
              }
            />
            {fieldErrors.totalCopies && (
              <p className="text-xs text-rose-600">{fieldErrors.totalCopies}</p>
            )}
          </div>
          <div>
            <label className="label-text" htmlFor="modal-desc">
              Description (optional)
            </label>
            <textarea
              id="modal-desc"
              rows={3}
              className="input-field resize-y"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>
          <div>
            <label className="label-text" htmlFor="modal-cover">
              Cover URL (optional)
            </label>
            <input
              id="modal-cover"
              className="input-field"
              value={form.coverUrl}
              onChange={(e) => setForm((f) => ({ ...f, coverUrl: e.target.value }))}
            />
          </div>
          <div className="flex flex-col-reverse justify-end gap-2 pt-2 sm:flex-row">
            <button type="button" onClick={onClose} className="btn-secondary sm:min-w-[6rem]">
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary min-w-[8rem] sm:min-w-[7rem]"
            >
              {submitting && <LoadingSpinner size="sm" />}
              {isEdit ? "Update" : "Add book"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
