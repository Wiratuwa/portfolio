import type { SceneEntry } from "./types"

/** The plain version of a scene: every fact visible, no click needed. */
export default function EntryList({ entries, label }: { entries: SceneEntry[]; label: string }) {
  const hasStatus = entries.some((entry) => entry.status)
  const columns = ["Date", "Name", "Field or role", "Details", ...(hasStatus ? ["Status"] : [])]
  const cell = "py-1 align-top md:py-5 md:pr-6 md:last:pr-0 max-md:block"

  return (
    <table aria-label={label} className="mt-10 w-full border-b border-sand/20 text-left max-md:block">
      <thead className="max-md:sr-only">
        <tr>
          {columns.map((column) => (
            <th key={column} scope="col" className="pr-6 pb-3 font-semibold last:pr-0">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="max-md:block">
        {entries.map(({ id, when, dateTime, title, role, line, status }) => (
          <tr key={id} className="border-t border-sand/20 max-md:block max-md:py-5">
            <td className={`${cell} tabular-nums md:w-40`}>
              {dateTime ? <time dateTime={dateTime}>{when}</time> : when}
            </td>
            <th scope="row" className={`${cell} text-lg font-semibold md:w-64`}>{title}</th>
            <td className={`${cell} md:w-40`}>{role}</td>
            <td className={cell}>{line}</td>
            {hasStatus && <td className={`${cell} font-semibold text-ember`}>{status}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
