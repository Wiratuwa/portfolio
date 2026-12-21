export default function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <div>
      <h2 id={id} data-split className="text-4xl leading-[1.2] font-semibold tracking-tight text-balance sm:text-5xl">
        {children}
      </h2>
      <span data-underline aria-hidden="true" className="mt-2 block h-1.5 w-24 origin-left rounded-full bg-ember" />
    </div>
  )
}
