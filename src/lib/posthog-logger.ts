import posthog from "posthog-js";

type PrototypeLogAttributes = Record<string, boolean | number | string>;

const posthogToken = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
const posthogHost = import.meta.env.VITE_PUBLIC_POSTHOG_HOST?.trim();

export function logPrototypeInfo(message: string, attributes: PrototypeLogAttributes = {}) {
  if (!posthogToken || !posthogHost) return;
  posthog.logger.info(message, attributes);
}
