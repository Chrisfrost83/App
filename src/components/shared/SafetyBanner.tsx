export function SafetyBanner({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-xl border-2 border-amber-500 bg-amber-950/40 p-4 text-lg text-amber-100">
      <span className="font-bold">Safety: </span>
      {message}
    </div>
  );
}
