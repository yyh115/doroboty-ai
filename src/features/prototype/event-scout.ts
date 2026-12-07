import posthog from "posthog-js";

const listingPath = "/oferty";
const scoutButton = "all-offers";
let initialized = false;

export function captureListingPageview() {
  const token = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  const host = import.meta.env.VITE_PUBLIC_POSTHOG_HOST?.trim();
  if (!token || !host) return;

  if (!initialized) {
    posthog.init(token, {
      api_host: host,
      autocapture: {
        dom_event_allowlist: ["click"],
        css_selector_allowlist: [`button[data-event-scout="${scoutButton}"]`],
      },
      capture_pageview: false,
      capture_pageleave: false,
      disable_session_recording: true,
      disable_surveys: true,
      disable_external_dependency_loading: true,
      advanced_disable_flags: true,
      advanced_disable_toolbar_metrics: true,
      capture_dead_clicks: false,
      person_profiles: "never",
      persistence: "memory",
      ip: false,
      mask_all_text: true,
      mask_all_element_attributes: true,
      before_send(event) {
        const route = window.location.hash.slice(1).split("?")[0].replace(/\/$/, "");
        if (route !== listingPath || !event?.properties) return null;
        if (event.event !== "$pageview" && event.event !== "$autocapture") return null;

        // Keep the canonical listing URL and a fixed button label, never search terms or DOM text.
        return {
          ...event,
          properties: {
            token: event.properties.token,
            distinct_id: event.properties.distinct_id,
            $process_person_profile: false,
            $current_url: `${window.location.origin}${window.location.pathname}#${listingPath}`,
            ...(event.event === "$autocapture" && {
              $event_type: "click",
              button: "Wszystkie oferty",
            }),
          },
        };
      },
    });
    initialized = true;
  }

  posthog.capture("$pageview");
}
