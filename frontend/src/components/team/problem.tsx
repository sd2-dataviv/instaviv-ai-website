import { Button } from "@/components/ui/button";
import { team } from "@/content/team";
import { ApiError } from "@/lib/api/client";

/** For problems that have nothing to do with what the member has entered. */
export function problemText(error: unknown): string {
  const status = error instanceof ApiError ? error.status : null;
  if (status === 0) return team.noConnection;
  if (status === 429) return team.tooManyTries;
  return team.serverProblem;
}

/** The outer element is always there: screen readers announce only what appears inside it. */
export function Problem({ text }: { text: string | null }) {
  return (
    <div role="alert">
      {text && (
        <p className="mt-4 rounded-control bg-error-soft px-4 py-3 font-semibold text-error">
          {text}
        </p>
      )}
    </div>
  );
}

/** Instead of something that could not be loaded. */
export function LoadProblem({
  text,
  retrying,
  onRetry,
}: {
  text: string;
  retrying: boolean;
  onRetry: () => unknown;
}) {
  return (
    <div>
      <Problem text={text} />
      <Button className="mt-4" onClick={() => void onRetry()}>
        {retrying ? team.loading : team.retry}
      </Button>
    </div>
  );
}
