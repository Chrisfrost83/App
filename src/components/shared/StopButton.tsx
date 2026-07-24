import { Button } from './Button';

export function StopButton({ onStop }: { onStop: () => void }) {
  return (
    <Button
      variant="danger"
      size="lg"
      onClick={onStop}
      className="fixed bottom-6 right-6 z-50 shadow-lg"
      aria-label="Stop assessment immediately"
    >
      Stop Assessment
    </Button>
  );
}
