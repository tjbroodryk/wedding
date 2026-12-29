"use client";

import "@cotera/griddle/style.css";
import {
  createDataGridViewModel,
  DataGrid,
  dataGridEditKey,
  type DataGridCellContext,
  type DataGridCellEdit,
  type DataGridColumn,
} from "@cotera/griddle";
import { createMemoryDataSource } from "@cotera/griddle/memory";
import { createGridController } from "@cotera/griddle/source";
import {
  createContext,
  Fragment,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";
import { DIETARY_LABELS, DIETARY_NEEDS } from "@/dietary";
import { formatLinks, type GuestLinks, parseLinks } from "@/guest-links";
import { matchesName } from "@/name-search";
import type { GuestRow } from "@/server/guest-table";
import { removeGuest, saveGuests } from "../actions";
import { GuestPhoto } from "./guest-photo";
import { LinkGuests } from "./link-guests";

type Column = DataGridColumn<GuestRow>;

const REPLIES = ["Coming", "Can't come"] satisfies GuestRow["reply"][];
const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

/** Column ids are row keys, which is how an edit finds its way back to the row. */
const column = (
  id: keyof GuestRow,
  header: string,
  options: Partial<Column> = {},
): Column => ({
  id,
  header,
  type: "text",
  getValue: (row) => row[id],
  // Otherwise empty cells say "null".
  renderCell: ({ value }) => (value === null ? "" : undefined),
  ...options,
});

const columns: Column[] = [
  column("name", "Name", { pinned: "left", editable: true, width: 170 }),
  {
    id: "photo",
    header: "Photo",
    width: 100,
    sortable: false,
    filterable: false,
    getValue: () => null,
    renderCell: ({ row }) => (
      <PhotoCell rowId={row.id} name={row.name} url={row.photo} />
    ),
  },
  column("nickname", "Nickname", { editable: true, width: 140 }),
  column("responded", "Responded", { type: "boolean", width: 130 }),
  column("linked", "Linked to", {
    width: 280,
    // It holds guests' ids, which mean nothing in a sort or a filter.
    sortable: false,
    filterable: false,
    renderCell: ({ row }) => <LinkedGuests row={row} />,
  }),
  column("reply", "Reply", {
    type: "category",
    editable: true,
    getEditOptions: () => REPLIES,
    width: 130,
  }),
  ...DIETARY_NEEDS.map((need) =>
    column(need, DIETARY_LABELS[need], {
      type: "boolean",
      width: 155,
      renderCell: (cell) => (
        <TickBox cell={cell} label={DIETARY_LABELS[need]} />
      ),
    }),
  ),
  column("dietary", "Allergies and other", { editable: true, width: 200 }),
  column("starter", "Starter", { editable: true, width: 150 }),
  column("main", "Main", { editable: true, width: 150 }),
  column("dessert", "Dessert", { editable: true, width: 150 }),
  column("notes", "Notes", { editable: true, width: 220 }),
  column("phone", "Mobile", { editable: true, width: 160 }),
  column("optedOut", "Opted out of texts", {
    type: "boolean",
    width: 170,
    // Only people on the guest list are ever texted.
    renderCell: (cell) =>
      isListed(cell.row) ? (
        <TickBox cell={cell} label="Opted out of texts" />
      ) : (
        ""
      ),
  }),
  column("repliedAt", "Last updated", {
    type: "timestamp",
    width: 150,
    renderCell: ({ row }) =>
      row.repliedAt ? DATE_FORMAT.format(new Date(row.repliedAt)) : "",
  }),
  column("answeredBy", "Answered by", { width: 150 }),
  column("change", "Changed their mind", { width: 260 }),
  {
    id: "remove",
    header: "Remove",
    width: 110,
    sortable: false,
    filterable: false,
    getValue: () => null,
    renderCell: ({ row }) => <RemoveGuest row={row} />,
  },
];

type Links = {
  setError: (error: string | null) => void;
  /** The rows as last saved. */
  saved: GuestRow[];
  goTo: (rowId: string) => void;
  /** Opens the search for people to link this guest to. */
  editLinks: (row: GuestRow) => void;
};
const LinksContext = createContext<Links>({
  saved: [],
  goTo: () => {},
  editLinks: () => {},
  setError: () => {},
});

/** The people a guest is linked to, and a button to change them. */
function LinkedGuests({ row }: { row: GuestRow }) {
  const { saved, editLinks } = useContext(LinksContext);
  if (row.linked === null)
    return row.broughtBy && <RowLinks to={[row.broughtBy]} />;
  const { guestIds, plusOne } = parseLinks(row.linked);
  const linked = saved
    .filter((guest) => isListed(guest) && guestIds.includes(guestIdOf(guest)))
    .map(({ id, name }) => ({ rowId: id, name }));
  if (plusOne && row.unlistedName) {
    linked.push({
      rowId: `${row.id}${row.unlistedName}`,
      name: row.unlistedName,
    });
  }
  return (
    <span className="flex items-center gap-3">
      <button
        type="button"
        aria-label={`Link guests to ${row.name}`}
        className="shrink-0 border border-ink/40 px-2 hover:bg-burgundy/10"
        onKeyDown={keepKeys}
        onClick={() => editLinks(row)}
      >
        {row.linked ? "Edit" : "Link +1…"}
      </button>
      <span className="truncate">
        <RowLinks to={linked} />
        {plusOne &&
          !row.unlistedName &&
          (linked.length > 0 ? ", and a +1" : "A +1, no name yet")}
      </span>
    </span>
  );
}

/** Names that jump to those people's rows. */
function RowLinks({ to }: { to: { rowId: string; name: string }[] }) {
  const { goTo } = useContext(LinksContext);
  return to.map(({ rowId, name }, index) => (
    <Fragment key={rowId}>
      {index > 0 && ", "}
      <button
        type="button"
        className="underline"
        onKeyDown={keepKeys}
        onClick={() => goTo(rowId)}
      >
        {name}
      </button>
    </Fragment>
  ));
}

function PhotoCell(props: { rowId: string; name: string; url: string | null }) {
  const { setError } = useContext(LinksContext);
  // Clicks in the open photo would otherwise reach the grid as clicks on this cell.
  const keepClicks = (event: React.SyntheticEvent) => event.stopPropagation();
  return (
    <div onKeyDown={keepKeys} onClick={keepClicks} onDoubleClick={keepClicks}>
      <GuestPhoto {...props} onError={setError} />
    </div>
  );
}

/** The grid takes Enter and Space for itself, which would stop them pressing a button in a cell. */
const keepKeys = (event: React.KeyboardEvent) => event.stopPropagation();

/** Ticks in one click, where the grid's own editor is a true or false dropdown. */
function TickBox({
  cell,
  label,
}: {
  cell: DataGridCellContext<GuestRow>;
  label: string;
}) {
  return (
    <input
      type="checkbox"
      aria-label={`${cell.row.name}: ${label}`}
      checked={cell.value === true}
      onChange={() => cell.commands.commitEdit(cell.value !== true)}
      className="block size-4 cursor-pointer accent-burgundy"
    />
  );
}

function RemoveGuest({ row }: { row: GuestRow }) {
  const [pending, startTransition] = useTransition();
  // An unlisted +1 goes when their guest's reply changes.
  if (!isListed(row)) return "";
  return (
    <button
      type="button"
      disabled={pending}
      aria-label={`Remove ${row.name}`}
      className="underline"
      onKeyDown={keepKeys}
      onClick={() => {
        if (
          !confirm(
            `Remove ${row.name}? Their reply and food choices will be deleted too.`,
          )
        )
          return;
        startTransition(() => removeGuest(guestIdOf(row)));
      }}
    >
      Remove
    </button>
  );
}

const getRowId = (row: GuestRow) => row.id;
/** An unlisted +1's row id has their name after the guest's id. */
const isListed = (row: GuestRow) => row.id === `${guestIdOf(row)}:`;
const guestIdOf = (row: GuestRow) => row.id.slice(0, row.id.indexOf(":"));

function createGrid(
  initialRows: GuestRow[],
  viewModel: ReturnType<typeof createViewModel>,
) {
  let rows = initialRows;
  const controller = createGridController({
    source: createMemoryDataSource({ rows: () => rows, columns }),
    viewModel,
    getRowId,
    pageSize: 1000,
  });
  return {
    controller,
    /** The grid only marks an edited cell, so this puts the new value in it. */
    show(rowId: DataGridCellEdit["rowId"], columnId: string, value: unknown) {
      // The search can hide a row that has unsaved edits.
      if (!rows.some((row) => row.id === rowId)) return;
      // Both copies: the one on screen, and the one that sorting and filtering start from.
      rows = rows.map((row) =>
        row.id === rowId ? { ...row, [columnId]: value } : row,
      );
      controller.rowSource.applyPatch({
        type: "update-cell",
        rowId,
        columnId,
        value,
      });
    },
  };
}

const createViewModel = () => createDataGridViewModel<GuestRow>({ columns });

export function GuestGrid({ rows }: { rows: GuestRow[] }) {
  const frame = useRef<HTMLDivElement>(null);
  const [viewModel] = useState(createViewModel);
  const [grid, setGrid] = useState<ReturnType<typeof createGrid> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [linking, setLinking] = useState<GuestRow | null>(null);
  const [search, setSearch] = useState("");
  const found = useMemo(
    () => rows.filter((row) => matchesName(row, search)),
    [rows, search],
  );
  /** A row to go to once the grid has everybody in it again. */
  const goToNext = useRef<string>(null);

  function goTo(rowId: string) {
    if (!found.some((row) => row.id === rowId)) {
      goToNext.current = rowId;
      setSearch("");
      return;
    }
    const index = () =>
      grid?.controller.rowSource.rows
        .snapshot()
        .findIndex((row) => row.id === rowId) ?? -1;
    if (index() === -1) viewModel.clearFilters();
    // Gives the grid a moment to bring back anything that was filtered out.
    requestAnimationFrame(() => {
      const rowIndex = index();
      if (rowIndex === -1) return;
      viewModel.selectOnly(rowId);
      // The bottom of the table can be below the screen.
      frame.current?.scrollIntoView({ block: "nearest" });
      const rowTop = rowIndex * viewModel.rowHeight.snapshot();
      frame.current
        ?.querySelector(".overflow-auto")
        ?.scrollTo({ top: Math.max(0, rowTop - 100) });
    });
  }

  useEffect(() => {
    const rowId = goToNext.current;
    goToNext.current = null;
    if (rowId) goTo(rowId);
    // Only a new grid can have brought the row back.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grid]);

  // Saving, adding, removing or searching changes the rows. The old grid stays up until the new one has loaded,
  // so nothing flickers.
  useEffect(() => {
    const next = createGrid(found, viewModel);
    // Carry over unsaved edits, except to people who have just been removed.
    const ids = new Set(rows.map(getRowId));
    const pending = Object.entries(viewModel.pendingEdits.snapshot());
    const kept = pending.filter(
      ([, edit]) => edit && ids.has(String(edit.rowId)),
    );
    if (kept.length < pending.length)
      viewModel.pendingEdits.set(Object.fromEntries(kept));
    for (const [, edit] of kept)
      if (edit) next.show(edit.rowId, edit.columnId, edit.value);
    const unsubscribe = next.controller.status.subscribe((status) => {
      if (status === "ready") setGrid(next);
    });
    return () => {
      unsubscribe();
      next.controller.dispose();
    };
  }, [rows, found, viewModel]);

  /** The dropdown or button in the cell that the arrow keys are on. */
  const focusedControl = () =>
    frame.current?.querySelector<HTMLElement>(
      "[role=gridcell][data-focused=true] :is(select, button, input)",
    );

  /**
   * Compares an edit with what's saved. The grid does this too, but it takes the value on screen as
   * the saved one when the cell started out empty, so a second edit would forget the blank.
   */
  function trackEdit({
    rowId,
    columnId,
    value,
  }: Omit<DataGridCellEdit, "previousValue">) {
    const saved = rows.find((row) => row.id === rowId);
    const previousValue = saved?.[columnId as keyof GuestRow] ?? null;
    const edits = { ...viewModel.pendingEdits.snapshot() };
    const key = dataGridEditKey(rowId, columnId);
    delete edits[key];
    if (value !== previousValue)
      edits[key] = { rowId, columnId, previousValue, value };
    viewModel.pendingEdits.set(edits);
  }

  function edit({
    rowId,
    columnId,
    value,
  }: Omit<DataGridCellEdit, "previousValue">) {
    grid?.show(rowId, columnId, value);
    trackEdit({ rowId, columnId, value });
  }

  /** Links work both ways, so this changes everyone who was added or taken away too. */
  function editLinks(guest: GuestRow, links: GuestLinks) {
    const guestId = guestIdOf(guest);
    const pending = viewModel.pendingEdits.snapshot();
    for (const other of rows) {
      const otherId = guestIdOf(other);
      if (!isListed(other) || otherId === guestId) continue;
      const unsaved = pending[dataGridEditKey(other.id, "linked")];
      const theirs = parseLinks(
        String((unsaved ?? { value: other.linked }).value ?? ""),
      );
      const isLinked = links.guestIds.includes(otherId);
      if (theirs.guestIds.includes(guestId) === isLinked) continue;
      const guestIds = isLinked
        ? [...theirs.guestIds, guestId]
        : theirs.guestIds.filter((id) => id !== guestId);
      edit({
        rowId: other.id,
        columnId: "linked",
        value: formatLinks({ ...theirs, guestIds }),
      });
    }
    edit({ rowId: guest.id, columnId: "linked", value: formatLinks(links) });
  }

  async function save(edits: DataGridCellEdit[]) {
    setError(null);
    const result = await saveGuests(
      edits.map(({ rowId, columnId, value }) => ({
        rowId,
        columnId,
        value: value === null ? null : String(value),
      })),
    ).catch(() => ({
      error: "Couldn't save. Check your connection and try again.",
    }));
    if (!result.error) return;
    setError(result.error);
    // Tells the grid to keep the edits, so they can be fixed or tried again.
    throw new Error(result.error);
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-end gap-x-4 gap-y-2">
        <label className="grid w-72 max-w-full gap-1 text-sm font-medium">
          Search by name or nickname
          <input
            type="search"
            autoComplete="off"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="field w-full"
          />
        </label>
        <p role="status" className="py-2">
          {search.trim() &&
            (found.length === 0
              ? "Nobody matches"
              : `Showing ${found.length} of ${rows.length}`)}
        </p>
      </div>
      {error && (
        <p role="alert" className="mb-3 text-burgundy">
          {error}
        </p>
      )}
      <div ref={frame} className="h-[70dvh] border-2 border-ink">
        <LinksContext
          value={{ saved: rows, goTo, setError, editLinks: setLinking }}
        >
          {grid && (
            <DataGrid
              {...grid.controller.gridProps}
              viewModel={viewModel}
              getRowId={getRowId}
              className="rounded-none"
              onSelectCell={(cell) => {
                if (cell.state.editable) cell.commands.beginEdit();
                else if (typeof cell.value === "boolean")
                  focusedControl()?.click();
                else focusedControl()?.focus();
              }}
              onCellEdit={({ rowId, columnId, value }) => {
                edit({ rowId, columnId, value });
                // The editor had the focus. Give it to the grid so the arrow keys carry on working.
                requestAnimationFrame(() => {
                  const active = document.activeElement;
                  if (
                    active !== document.body &&
                    !active?.matches("[type=checkbox]")
                  )
                    return;
                  frame.current
                    ?.querySelector<HTMLElement>("[role=grid]")
                    ?.focus();
                });
              }}
              onSaveEdits={save}
              onRevertEdits={(edits) => {
                setError(null);
                for (const edit of edits)
                  grid.show(edit.rowId, edit.columnId, edit.previousValue);
              }}
            />
          )}
        </LinksContext>
      </div>
      {linking && (
        <LinkGuests
          name={linking.name}
          links={parseLinks(linking.linked ?? "")}
          choices={rows
            .filter((guest) => isListed(guest) && guest.id !== linking.id)
            .map((guest) => ({ ...guest, guestId: guestIdOf(guest) }))}
          onSave={(links) => editLinks(linking, links)}
          onClose={() => setLinking(null)}
        />
      )}
    </>
  );
}
