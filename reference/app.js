const API_BASE = "https://91nn1crftd.execute-api.us-east-1.amazonaws.com";
const GENERATE_TOKEN_HEADER = "czAPGomhP3M57B3rdXQgR1zO3XbK0k";
const RSVP_CONTACT_PHONE = "+1 (00) 00000 0000";

const state = {
  token: "",
  party: null,
  activeView: "lookup",
  submitResult: null,
};

const elements = {
  heroTitle: document.querySelector("#hero-title"),
  heroText: document.querySelector("#hero-text"),
  tokenForm: document.querySelector("#token-form"),
  lookupError: document.querySelector("#lookup-error"),
  summaryName: document.querySelector("#summary-name"),
  partySubmittedMessage: document.querySelector("#party-submitted-message"),
  partyGuestList: document.querySelector("#party-guest-list"),
  continueToRsvp: document.querySelector("#continue-to-rsvp"),
  backToLookup: document.querySelector("#back-to-lookup"),
  rsvpForm: document.querySelector("#rsvp-form"),
  partyNotes: document.querySelector("#party-notes"),
  guestList: document.querySelector("#guest-list"),
  backToParty: document.querySelector("#back-to-party"),
  submitButton: document.querySelector("#submit-button"),
  submitFeedback: document.querySelector("#submit-feedback"),
  partyError: document.querySelector("#party-error"),
  successMessage: document.querySelector("#success-message"),
  successName: document.querySelector("#success-name"),
  startOverSuccess: document.querySelector("#start-over-success"),
  views: document.querySelectorAll("[data-view]"),
};

const viewCopy = {
  lookup: {
    title: "Find your invitation.",
    text: "Enter the first and last name from the invitation to continue.",
  },
  party: {
    title: "Review your party.",
    text: "Take a quick look at the names on your invitation before moving on.",
  },
  respond: {
    title: "Share your RSVP.",
    text: "Tell us who will be attending and add any meal or dietary details.",
  },
  success: {
    title: "Thank you.",
    text: "Your response has been saved.",
  },
};

function setView(nextView) {
  state.activeView = nextView;

  elements.views.forEach((view) => {
    view.classList.toggle("is-active", view.dataset.view === nextView);
  });

  elements.heroTitle.textContent = viewCopy[nextView].title;
  elements.heroText.textContent = viewCopy[nextView].text;
}

function setBusy(button, busy, idleLabel, busyLabel) {
  button.disabled = busy;
  button.textContent = busy ? busyLabel : idleLabel;
}

function setFeedback(element, message) {
  element.hidden = !message;
  element.textContent = message || "";
}

const ERROR_MESSAGES = {
  GUEST_NOT_FOUND: "We couldn't find an invitation matching that name.",
};

function extractApiErrorCode(payload) {
  if (!payload || typeof payload === "string") {
    return "";
  }

  if (typeof payload.detail === "string") {
    return payload.detail;
  }

  if (typeof payload.error === "string") {
    return payload.error;
  }

  if (typeof payload.code === "string") {
    return payload.code;
  }

  return "";
}

function formatApiError(response, payload) {
  const errorCode = extractApiErrorCode(payload);

  if (errorCode && ERROR_MESSAGES[errorCode]) {
    return ERROR_MESSAGES[errorCode];
  }

  if (typeof payload === "string" && payload.trim()) {
    return payload;
  }

  if (payload && typeof payload === "object") {
    if (typeof payload.message === "string" && payload.message.trim()) {
      return payload.message;
    }

    if (typeof payload.detail === "string" && payload.detail.trim()) {
      return payload.detail;
    }

    if (typeof payload.error === "string" && payload.error.trim()) {
      return payload.error;
    }
  }

  return `${response.status} ${response.statusText}`;
}

function tryParseJson(value) {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();

  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    return value;
  }

  try {
    return JSON.parse(trimmed);
  } catch {
    return value;
  }
}

function normalizeErrorMessage(error) {
  if (error instanceof Error) {
    return normalizeErrorMessage(error.message);
  }

  const parsedError = tryParseJson(error);

  if (parsedError && typeof parsedError === "object") {
    const mappedCode = extractApiErrorCode(parsedError);

    if (mappedCode && ERROR_MESSAGES[mappedCode]) {
      return ERROR_MESSAGES[mappedCode];
    }

    if (typeof parsedError.message === "string" && parsedError.message.trim()) {
      return parsedError.message;
    }

    if (typeof parsedError.detail === "string" && parsedError.detail.trim()) {
      return ERROR_MESSAGES[parsedError.detail] || parsedError.detail;
    }

    if (typeof parsedError.error === "string" && parsedError.error.trim()) {
      return parsedError.error;
    }
  }

  if (typeof parsedError === "string" && parsedError.trim()) {
    return ERROR_MESSAGES[parsedError] || parsedError;
  }

  return "Something went wrong. Please try again.";
}

async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {});

  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (state.token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${state.token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get("content-type") || "";
  const rawPayload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  const payload = tryParseJson(rawPayload);

  if (!response.ok) {
    throw new Error(formatApiError(response, payload));
  }

  return payload;
}

function buildTokenHeaders() {
  const headers = {};

  if (GENERATE_TOKEN_HEADER) {
    headers["x-generate-token"] = GENERATE_TOKEN_HEADER;
  }

  return headers;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderPartySummary() {
  const party = state.party;
  const alreadySubmitted =
    party.rsvp_status === "submitted" || Boolean(party.submitted_at);

  elements.summaryName.textContent = party.display_name;
  elements.partyGuestList.innerHTML = "";
  setFeedback(
    elements.partySubmittedMessage,
    alreadySubmitted
      ? `We already have your RSVP. If you need to make any changes, please contact ${RSVP_CONTACT_PHONE}.`
      : ""
  );

  party.guests.forEach((guest) => {
    const card = document.createElement("article");
    card.className = "guest-card";
    const response = guest.response;
    const responseSummary = response
      ? [
          response.is_attending === true
            ? "Attending"
            : response.is_attending === false
              ? "Not attending"
              : "No attendance set",
          response.meal_choice ? `Meal: ${response.meal_choice}` : "",
        ]
          .filter(Boolean)
          .join(" • ")
      : "No response on file";
    card.innerHTML = `
      <header>
        <div>
          <h3>${escapeHtml(guest.first_name)} ${escapeHtml(guest.last_name)}</h3>
          <div class="guest-meta">${guest.is_primary ? "Main invitee" : "Guest"}</div>
        </div>
      </header>
      ${response ? `<p class="inline-note">Current response: ${escapeHtml(responseSummary)}</p>` : ""}
    `;
    elements.partyGuestList.appendChild(card);
  });

  elements.continueToRsvp.disabled = party.is_locked || alreadySubmitted;
  elements.continueToRsvp.textContent = party.is_locked
    ? "Responses are closed"
    : alreadySubmitted
      ? "RSVP already received"
    : "Continue";
}

function renderRsvpForm() {
  const party = state.party;

  elements.partyNotes.value = party.notes || "";
  elements.partyNotes.disabled = party.is_locked;
  elements.guestList.innerHTML = "";

  const hasEditableGuests = party.guests.some(
    (guest) => guest.can_rsvp && !party.is_locked
  );

  party.guests.forEach((guest, index) => {
    if (!guest.can_rsvp) {
      return;
    }

    const card = document.createElement("article");
    card.className = "guest-card";

    const response = guest.response || {};
    const canEdit = !party.is_locked;
    const existingAttendance =
      response.is_attending === true
        ? "Attending"
        : response.is_attending === false
          ? "Not attending"
          : "No attendance set";

    card.innerHTML = `
      <header>
        <div>
          <h3>${escapeHtml(guest.first_name)} ${escapeHtml(guest.last_name)}</h3>
          ${response.is_attending !== undefined ? `<div class="guest-meta">Current response: ${escapeHtml(existingAttendance)}</div>` : ""}
        </div>
      </header>
      <div class="guest-grid">
        <label>
          Attending
          <select name="is_attending" data-index="${index}" ${canEdit ? "" : "disabled"}>
            <option value="">No response</option>
            <option value="true" ${response.is_attending === true ? "selected" : ""}>Attending</option>
            <option value="false" ${response.is_attending === false ? "selected" : ""}>Not attending</option>
          </select>
        </label>
        <label>
          Meal choice
          <select name="meal_choice" data-index="${index}" ${canEdit ? "" : "disabled"}>
            <option value="">Select a meal</option>
            <option value="Meal A" ${response.meal_choice === "Meal A" ? "selected" : ""}>Meal A</option>
            <option value="Meal B" ${response.meal_choice === "Meal B" ? "selected" : ""}>Meal B</option>
          </select>
        </label>
        <label class="full">
          Dietary requirements
          <textarea name="dietary_requirements" data-index="${index}" rows="2" ${canEdit ? "" : "disabled"}>${escapeHtml(response.dietary_requirements || "")}</textarea>
        </label>
      </div>
    `;

    elements.guestList.appendChild(card);
  });

  elements.submitButton.disabled = !hasEditableGuests;
  elements.submitButton.textContent = party.is_locked ? "Responses are closed" : "Send RSVP";
}

function renderSuccessView() {
  const partyName = state.party?.display_name || "Your invitation";
  const message = state.submitResult?.message || "Your RSVP has been received.";
  elements.successName.textContent = partyName;
  elements.successMessage.textContent = message;
}

function buildSubmitPayload() {
  const party = state.party;

  return {
    party_public_id: party.party_public_id,
    notes: elements.partyNotes.value || "",
    responses: party.guests
      .map((guest, index) => ({ guest, index }))
      .filter(({ guest }) => guest.can_rsvp)
      .map(({ guest, index }) => {
        const selector = `[data-index="${index}"]`;
        const isAttendingValue = elements.guestList.querySelector(
          `select[name="is_attending"]${selector}`
        )?.value;

        return {
          guest_id: guest.id,
          is_attending:
            isAttendingValue === "" ? null : isAttendingValue === "true",
          meal_choice:
            elements.guestList.querySelector(`select[name="meal_choice"]${selector}`)
              ?.value || "",
          dietary_requirements:
            elements.guestList.querySelector(
              `textarea[name="dietary_requirements"]${selector}`
            )?.value || "",
          notes: "",
        };
      }),
  };
}

async function loadParty(partyPublicId) {
  const response = await apiFetch(`/v1/rsvp/party/${partyPublicId}`);
  state.party = response;
  renderPartySummary();
  renderRsvpForm();
}

function resetFlow() {
  state.token = "";
  state.party = null;
  state.submitResult = null;
  elements.tokenForm.reset();
  elements.partyGuestList.innerHTML = "";
  elements.guestList.innerHTML = "";
  elements.partyNotes.value = "";
  setFeedback(elements.lookupError, "");
  setFeedback(elements.partyError, "");
  setFeedback(elements.submitFeedback, "");
  setView("lookup");
}

elements.tokenForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.submitter;
  const payload = Object.fromEntries(new FormData(elements.tokenForm).entries());

  setFeedback(elements.lookupError, "");
  setBusy(button, true, "Continue", "Looking up...");

  try {
    const tokenResponse = await apiFetch("/v1/rsvp/token", {
      method: "POST",
      headers: buildTokenHeaders(),
      body: JSON.stringify(payload),
    });

    state.token = tokenResponse.access_token;
    await loadParty(tokenResponse.party_public_id);
    setView("party");
  } catch (error) {
    setFeedback(elements.lookupError, normalizeErrorMessage(error));
  } finally {
    setBusy(button, false, "Continue", "Looking up...");
  }
});

elements.continueToRsvp.addEventListener("click", () => {
  if (!state.party || state.party.is_locked) {
    return;
  }

  setView("respond");
});

elements.backToLookup.addEventListener("click", resetFlow);

elements.backToParty.addEventListener("click", () => {
  setFeedback(elements.submitFeedback, "");
  setView("party");
});

elements.rsvpForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.submitter;

  setFeedback(elements.submitFeedback, "");
  setBusy(button, true, "Submit RSVP", "Submitting...");

  try {
    const response = await apiFetch("/v1/rsvp/submit", {
      method: "POST",
      body: JSON.stringify(buildSubmitPayload()),
    });

    state.submitResult = response;
    setFeedback(elements.submitFeedback, response.message || "RSVP submitted.");
    await loadParty(state.party.party_public_id);
    renderSuccessView();
    setView("success");
  } catch (error) {
    setFeedback(elements.submitFeedback, normalizeErrorMessage(error));
  } finally {
    setBusy(button, false, "Submit RSVP", "Submitting...");
  }
});

elements.startOverSuccess.addEventListener("click", resetFlow);

setView("lookup");
