/**
 * Persistent, unmissable disclaimer shown on every screen (not just the
 * welcome page) so it can never be skipped by navigating directly to a
 * route, refreshing mid-assessment, or sharing a deep link during private
 * testing.
 */
export function PrototypeDisclaimer() {
  return (
    <div
      role="note"
      aria-label="Prototype disclaimer"
      className="border-b border-amber-700 bg-amber-950 px-4 py-2 text-center text-sm font-medium text-amber-200"
    >
      Technical prototype for private testing only. Not a medical device. Not clinically validated. Does not
      diagnose, predict falls, or replace professional assessment.
    </div>
  );
}
