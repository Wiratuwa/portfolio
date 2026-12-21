export default function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <div>
      <h2 id={id} data-split className="text-4xl leading-[1.1] font-semibold tracking-[-0.03em] text-balance sm:text-5xl">
        {children}
      </h2>
      <span data-underline aria-hidden="true" className="mt-2.5 block h-1 w-20 origin-left rounded-full bg-ember" />
    </div>
  )
}
