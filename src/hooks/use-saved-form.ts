import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  type FormEvent,
} from "react";

import type { FormState } from "@/server/run-form-action";

/**
 * useActionState for a form people type into. React empties a form after
 * every action, even one that failed; this keeps what was typed, and empties
 * it only after success when `clear` is set.
 */
export function useSavedForm(
  save: (previous: FormState, form: FormData) => Promise<FormState>,
  { clear = false } = {},
) {
  const [state, action, saving] = useActionState(save, null);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (clear && state?.ok) ref.current?.reset();
  }, [clear, state]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => action(form));
  }
  return { state, saving, form: { ref, action, onSubmit } };
}
