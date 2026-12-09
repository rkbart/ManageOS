import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DeleteButton } from "@/components/delete-button";
import { deleteRecordAction, saveRecordAction } from "@/app/actions";
import {
  getRecord,
  listRecords,
  displayValue,
  type RecordRow,
} from "@/lib/records";
import { currentUser } from "@/lib/auth";
import { industry } from "@/generated/industry";
import { project } from "@/generated/project";
import { moduleEnabled } from "@/lib/modules";

type Search = Record<string, string | string[] | undefined>;
function valueAsFormString(value: unknown, fieldName = ""): string {
  if (value instanceof Date) {
    const local = new Date(
      value.getTime() - value.getTimezoneOffset() * 60_000,
    ).toISOString();
    return local.slice(0, 16);
  }
  if (typeof value === "number" && fieldName.endsWith("Cents"))
    return (value / 100).toFixed(2);
  if (typeof value === "boolean") return String(value);
  return value === null || value === undefined ? "" : String(value);
}

export default async function ResourcePage({
  params,
  searchParams,
}: {
  params: Promise<{ module: string }>;
  searchParams: Promise<Search>;
}) {
  const { module: moduleId } = await params;
  const search = await searchParams;
  const resource = industry.resources.find(
    (entry) => entry.module === moduleId,
  );
  if (!moduleEnabled(moduleId) || !resource) notFound();
  const actor = await currentUser();
  if (!actor) redirect("/login");
  const allRows = await listRecords(moduleId);
  const q =
    typeof search.q === "string" ? search.q.trim().toLocaleLowerCase() : "";
  const matching = q
    ? allRows.filter((row) =>
        Object.values(row).some((value) =>
          displayValue(value, "").toLocaleLowerCase().includes(q),
        ),
      )
    : allRows;
  const requestedPage = Number(search.page ?? "1");
  const page =
    Number.isSafeInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;
  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(matching.length / pageSize));
  const rows = matching.slice(
    (Math.min(page, totalPages) - 1) * pageSize,
    Math.min(page, totalPages) * pageSize,
  );
  const editId = typeof search.edit === "string" ? search.edit : "";
  const editing = editId ? await getRecord(moduleId, editId) : null;
  if (editId && !editing) notFound();
  const relationOptions = new Map<string, RecordRow[]>();
  for (const field of resource.fields)
    if (field.relation && !relationOptions.has(field.relation))
      relationOptions.set(field.relation, await listRecords(field.relation));
  const notice =
    typeof search.error === "string"
      ? search.error
      : search.saved
        ? `${resource.singular} saved.`
        : search.deleted
          ? `${resource.singular} deleted.`
          : "";
  return (
    <div className="page-content">
      <header className="page-header">
        <div>
          <p className="eyebrow">{industry.displayName} workspace</p>
          <h1>{resource.title}</h1>
          <p className="muted">
            Create, update, and find {resource.title.toLocaleLowerCase()}.
          </p>
        </div>
        <div className="header-count">
          <strong>{matching.length}</strong>
          <span>
            {matching.length === 1
              ? resource.singular.toLocaleLowerCase()
              : resource.title.toLocaleLowerCase()}
          </span>
        </div>
      </header>
      {notice && (
        <p
          className={`notice ${search.error ? "notice-error" : "notice-success"}`}
          role="status"
        >
          {search.error
            ? "The record could not be saved. Check required fields and related records."
            : notice}
        </p>
      )}
      <section className="workspace-grid">
        <div className="panel records-panel">
          <div className="panel-heading">
            <div>
              <h2>Records</h2>
              <p>Latest records appear first.</p>
            </div>
            <form className="search-form" action={`/${moduleId}`}>
              <label className="sr-only" htmlFor="record-search">
                Search records
              </label>
              <input
                id="record-search"
                name="q"
                placeholder={`Search ${resource.title.toLowerCase()}`}
                defaultValue={q}
              />
              <button className="button button-quiet" type="submit">
                Search
              </button>
            </form>
          </div>
          {rows.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">＋</span>
              <h3>
                {q
                  ? "No matching records"
                  : `No ${resource.title.toLowerCase()} yet`}
              </h3>
              <p>
                {q
                  ? "Try a different search."
                  : `Add your first ${resource.singular.toLowerCase()} using the form.`}
              </p>
            </div>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {resource.fields.map((field) => (
                      <th key={field.name}>{field.label}</th>
                    ))}
                    <th>
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={String(row.id)}>
                      {resource.fields.map((field) => {
                        const related = field.relation
                          ? relationOptions
                              .get(field.relation)
                              ?.find(
                                (candidate) => candidate.id === row[field.name],
                              )
                          : undefined;
                        const text = related
                          ? String(related.name ?? related.id)
                          : displayValue(row[field.name], field.name);
                        const status =
                          field.name === "status" || field.name === "active";
                        return (
                          <td key={field.name}>
                            {status ? (
                              <span
                                className={`status-pill status-${text.toLowerCase()}`}
                              >
                                {text}
                              </span>
                            ) : (
                              text
                            )}
                          </td>
                        );
                      })}
                      <td className="row-actions">
                        <Link
                          className="button button-small button-quiet"
                          href={`/${moduleId}?edit=${row.id}`}
                        >
                          Edit
                        </Link>
                        {actor.role === "ADMIN" && (
                          <form action={deleteRecordAction}>
                            <input
                              type="hidden"
                              name="moduleId"
                              value={moduleId}
                            />
                            <input
                              type="hidden"
                              name="recordId"
                              value={String(row.id)}
                            />
                            <DeleteButton
                              label={resource.singular.toLowerCase()}
                            />
                          </form>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {matching.length > pageSize && (
            <nav className="pagination" aria-label="Record pages">
              <span>
                Page {Math.min(page, totalPages)} of {totalPages}
              </span>
              <div>
                {page > 1 && (
                  <Link
                    className="button button-small button-quiet"
                    href={`/${moduleId}?q=${encodeURIComponent(q)}&page=${page - 1}`}
                  >
                    Previous
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    className="button button-small button-quiet"
                    href={`/${moduleId}?q=${encodeURIComponent(q)}&page=${page + 1}`}
                  >
                    Next
                  </Link>
                )}
              </div>
            </nav>
          )}
        </div>
        <aside className="panel form-panel">
          <div className="panel-heading">
            <div>
              <h2>
                {editing
                  ? `Edit ${resource.singular.toLowerCase()}`
                  : `Add ${resource.singular.toLowerCase()}`}
              </h2>
              <p>
                {editing
                  ? "Update the details below."
                  : "Enter the details to create a record."}
              </p>
            </div>
          </div>
          <form action={saveRecordAction} className="stack-form">
            <input type="hidden" name="moduleId" value={moduleId} />
            {editing && (
              <input type="hidden" name="recordId" value={String(editing.id)} />
            )}
            {resource.fields.map((field) => (
              <label key={field.name}>
                {field.label}
                {field.name.endsWith("Cents") ? ` (${project.currency})` : ""}
                {field.type === "select" ? (
                  <select
                    name={field.name}
                    required={field.required}
                    defaultValue={valueAsFormString(editing?.[field.name])}
                  >
                    <option value="">Choose…</option>
                    {field.relation
                      ? (relationOptions.get(field.relation) ?? []).map(
                          (option) => (
                            <option
                              key={String(option.id)}
                              value={String(option.id)}
                            >
                              {String(option.name ?? option.id)}
                            </option>
                          ),
                        )
                      : field.options?.map((option) => (
                          <option key={option} value={option}>
                            {option === "true"
                              ? "Active"
                              : option === "false"
                                ? "Inactive"
                                : option}
                          </option>
                        ))}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    name={field.name}
                    required={field.required}
                    rows={3}
                    defaultValue={valueAsFormString(editing?.[field.name])}
                  />
                ) : (
                  <input
                    name={field.name}
                    type={field.type}
                    required={field.required}
                    min={field.type === "number" ? 0 : undefined}
                    step={
                      field.name.endsWith("Cents")
                        ? "0.01"
                        : field.type === "number"
                          ? 1
                          : undefined
                    }
                    defaultValue={valueAsFormString(
                      editing?.[field.name],
                      field.name,
                    )}
                  />
                )}
              </label>
            ))}
            <div className="form-actions">
              <button className="button button-primary" type="submit">
                {editing
                  ? "Save changes"
                  : `Create ${resource.singular.toLowerCase()}`}
              </button>
              {editing && (
                <Link className="button button-quiet" href={`/${moduleId}`}>
                  Cancel
                </Link>
              )}
            </div>
          </form>
        </aside>
      </section>
    </div>
  );
}
