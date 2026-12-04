/** Gemeinsamer Zustand aller Admin-Formulare (useActionState). */
export type ActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  /** Optionaler Wert, z. B. neu angelegte ID oder einmalig anzuzeigende Daten */
  data?: Record<string, unknown>;
};

export const initialState: ActionState = {};
