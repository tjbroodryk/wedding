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
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { DIETARY_LABELS, DIETARY_NEEDS } from "@/dietary";
import type { GuestRow } from "@/server/guest-table";
import { removeGuest, saveGuests } from "../actions";
import { GuestPhoto } from "./guest-photo";
import { LinkPlusOne, type PlusOneChoice } from "./link-plus-one";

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
  column("name", "Name", { pinned: "left", width: 170 }),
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
  column("responded", "Responded", { type: "boolean", width: 130 }),
  column("plusOne", "+1", {
    width: 250,
    // It holds a guest's id, which means nothing in a sort or a filter.
    sortable: false,
    filterable: false,
    renderCell: (cell) => <PlusOne cell={cell} />,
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
        <NeedBox cell={cell} label={DIETARY_LABELS[need]} />
      ),
    }),
  ),
  column("dietary", "Allergies and other", { editable: true, width: 200 }),
  column("starter", "Starter", { editable: true, width: 150 }),
  column("main", "Main", { editable: true, width: 150 }),
  column("dessert", "Dessert", { editable: true, width: 150 }),
  column("notes", "Notes", { editable: true, width: 220 }),
  column("phone", "Mobile", { width: 150 }),
  column("optedOut", "Opted out of texts", { type: "boolean", width: 170 }),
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
  /** Opens the search for somebody to link as this guest's +1. */
  linkPlusOne: (row: GuestRow) => void;
};
const LinksContext = createContext<Links>({
  saved: [],
  goTo: () => {},
  linkPlusOne: () => {},
  setError: () => {},
});

const LINK = "link";

/**
 * Picks a guest's +1 and jumps to their row. It has its own dropdown, because the grid's can only
 * offer the same choices on every row.
 */
function PlusOne({ cell }: { cell: DataGridCellContext<GuestRow> }) {
  const { saved, goTo, linkPlusOne } = useContext(LinksContext);
  const { row } = cell;
  if (row.plusOneOf) {
    const { rowId, name } = row.plusOneOf;
    return (
      <button
        type="button"
        className="underline"
        onKeyDown={keepKeys}
        onClick={() => goTo(rowId)}
      >
        {name}&rsquo;s +1
      </button>
    );
  }

  const linked = saved.find(
    (guest) => isListed(guest) && guestIdOf(guest) === row.plusOne,
  );
  const unlisted = saved.find(
    (guest) =>
      row.plusOne === "unlisted" &&
      !isListed(guest) &&
      guest.plusOneOf?.rowId === row.id,
  );
  const target = linked ?? unlisted;
  return (
    <span className="flex items-center gap-2">
      <select
        aria-label={`${row.name}'s +1`}
        value={row.plusOne ?? "none"}
        onChange={(event) => {
          // The dropdown keeps its old value until somebody is picked.
          if (event.target.value === LINK) linkPlusOne(row);
          else cell.commands.commitEdit(event.target.value);
        }}
        className="w-44"
      >
        <option value="none">No +1</option>
        <option value="unlisted">
          {row.unlistedName
            ? `${row.unlistedName} (not on the list)`
            : "Has a +1, no name yet"}
        </option>
        {linked && <option value={guestIdOf(linked)}>{linked.name}</option>}
        <option value={LINK}>
          {linked ? "Link someone else…" : "Link +1…"}
        </option>
      </select>
      {target && (
        <button
          type="button"
          aria-label={`Go to ${target.name}`}
          title={`Go to ${target.name}`}
          className="px-1"
          onKeyDown={keepKeys}
          onClick={() => goTo(target.id)}
        >
          &rarr;
        </button>
      )}
    </span>
  );
}

/** Everybody else on the guest list, with the reason if they can't be this guest's +1. */
function plusOneChoices(
  row: GuestRow,
  saved: GuestRow[],
  /** Each guest's +1 on screen, including unsaved changes. */
  plusOneOnScreen: (guest: GuestRow) => string | null,
): PlusOneChoice[] {
  const listed = saved.filter(isListed);
  const nameOfPlusOne = (id: string | null) =>
    listed.find((guest) => guestIdOf(guest) === id)?.name;
  return listed
    .filter((guest) => guest.id !== row.id)
    .map((guest) => {
      const own = plusOneOnScreen(guest);
      const holder = listed.find(
        (other) =>
          other.id !== row.id && plusOneOnScreen(other) === guestIdOf(guest),
      );
      let unavailable: string | null = null;
      if (holder) unavailable = `${holder.name}’s +1`;
      else if (own !== null && own !== "none")
        unavailable = `Has a +1${nameOfPlusOne(own) ? `, ${nameOfPlusOne(own)}` : ""}`;
      // They've been freed up on screen, but saving both changes at once could clash.
      else if (guest.plusOne !== "none" && guest.plusOneOf?.rowId !== row.id)
        unavailable = "Save your changes first";
      return {
        guestId: guestIdOf(guest),
        name: guest.name,
        phone: guest.phone,
        unavailable,
      };
    });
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
function NeedBox({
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

  function goTo(rowId: string) {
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

  // Saving, adding or removing sends new rows. The old grid stays up until the new one has loaded,
  // so nothing flickers.
  useEffect(() => {
    const next = createGrid(rows, viewModel);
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
  }, [rows, viewModel]);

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

  function plusOneOnScreen(guest: GuestRow): string | null {
    const pending =
      viewModel.pendingEdits.snapshot()[dataGridEditKey(guest.id, "plusOne")];
    return pending ? String(pending.value) : guest.plusOne;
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
      {error && (
        <p role="alert" className="mb-3 text-burgundy">
          {error}
        </p>
      )}
      <div ref={frame} className="h-[70dvh] border-2 border-ink">
        <LinksContext
          value={{ saved: rows, goTo, setError, linkPlusOne: setLinking }}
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
        <LinkPlusOne
          name={linking.name}
          choices={plusOneChoices(linking, rows, plusOneOnScreen)}
          onPick={(guestId) =>
            edit({ rowId: linking.id, columnId: "plusOne", value: guestId })
          }
          onClose={() => setLinking(null)}
        />
      )}
    </>
  );
}
