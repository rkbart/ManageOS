"use client";

export function DeleteButton({ label }: { label: string }) {
  return (
    <button
      className="button button-danger button-small"
      type="submit"
      onClick={(event) => {
        if (!window.confirm(`Delete ${label}? This action cannot be undone.`))
          event.preventDefault();
      }}
    >
      Delete
    </button>
  );
}
