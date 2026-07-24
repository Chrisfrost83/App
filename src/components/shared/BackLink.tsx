import Link from 'next/link';

interface BackLinkProps {
  href: string;
  label: string;
}

/** Consistent, always-visible back control (spec section 21: "clear back and stop controls"). */
export function BackLink({ href, label }: BackLinkProps) {
  return (
    <Link
      href={href}
      className="inline-flex w-fit items-center gap-1 rounded-lg px-2 py-1 text-base text-slate-300 underline decoration-slate-500 underline-offset-4 hover:text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
    >
      <span aria-hidden="true">←</span> {label}
    </Link>
  );
}
