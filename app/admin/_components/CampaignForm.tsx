"use client";

import { useActionState, useRef, useState } from "react";
import { campaign, type CampaignFormState } from "../actions";
import { ConfirmDialog } from "./Dialog";
import { buttonClass, inputClass } from "./ui";

// Compose → send a test to yourself → send to everyone (confirmed first).
export function CampaignForm({ subscribers }: { subscribers: number }) {
  const [state, action, pending] = useActionState<CampaignFormState, FormData>(
    campaign,
    {},
  );
  // Keyed by the response so fields refill with what was sent back (React clears a form after its action).
  return (
    <CampaignFields
      key={JSON.stringify(state)}
      state={state}
      action={action}
      pending={pending}
      subscribers={subscribers}
    />
  );
}

function CampaignFields({
  state,
  action,
  pending,
  subscribers,
}: {
  state: CampaignFormState;
  action: (f: FormData) => void;
  pending: boolean;
  subscribers: number;
}) {
  const val = state.values ?? {};
  const [confirming, setConfirming] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const mode = useRef<HTMLInputElement>(null);
  const f = state.fields ?? {};

  const submit = (m: "test" | "send") => {
    mode.current!.value = m;
    form.current!.requestSubmit();
  };

  return (
    <form
      ref={form}
      action={action}
      noValidate // the server checks every field and returns inline errors
      className="flex flex-col gap-4"
    >
      <input ref={mode} type="hidden" name="mode" defaultValue="test" />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Subject
        <input
          name="subject"
          defaultValue={val.subject}
          required
          maxLength={150}
          placeholder="Weekend deals: up to 30% off kitchen"
          aria-invalid={!!f.subject}
          className={inputClass}
        />
        {f.subject && (
          <span className="text-xs font-normal text-red-600">{f.subject}</span>
        )}
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Message
        <textarea
          name="body"
          defaultValue={val.body}
          required
          rows={8}
          maxLength={10000}
          placeholder={"Hi there,\n\nThis weekend only…"}
          aria-invalid={!!f.body}
          className={inputClass}
        />
        <span
          className={`text-xs font-normal ${f.body ? "text-red-600" : "text-neutral-500"}`}
        >
          {f.body ?? "Plain text. Leave a blank line between paragraphs."}
        </span>
      </label>
      <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Button text
          <input
            name="buttonLabel"
            defaultValue={val.buttonLabel}
            maxLength={40}
            placeholder="Shop now"
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Button link
          <input
            name="buttonUrl"
            type="url"
            defaultValue={val.buttonUrl}
            placeholder="https://yourdomain.co.ke/category/sale"
            aria-invalid={!!f.buttonUrl}
            className={inputClass}
          />
          {f.buttonUrl && (
            <span className="text-xs font-normal text-red-600">
              {f.buttonUrl}
            </span>
          )}
        </label>
      </div>

      <div className="flex flex-col gap-3 rounded-lg bg-neutral-50 p-4 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1.5 text-sm font-medium">
          Send a test to
          <input
            name="testTo"
            type="email"
            defaultValue={val.testTo}
            placeholder="you@example.com"
            aria-invalid={!!f.testTo}
            className={inputClass}
          />
          {f.testTo && (
            <span className="text-xs font-normal text-red-600">{f.testTo}</span>
          )}
        </label>
        <button
          type="button"
          disabled={pending}
          onClick={() => submit("test")}
          className={buttonClass.secondary}
        >
          Send test
        </button>
      </div>

      {state.error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {state.error}
        </p>
      )}
      {state.sent && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
        >
          {state.sent}
        </p>
      )}

      <button
        type="button"
        disabled={pending || subscribers === 0}
        onClick={() => setConfirming(true)}
        className={`${buttonClass.primary} w-fit`}
      >
        {pending
          ? "Sending…"
          : `Send to ${subscribers} ${subscribers === 1 ? "subscriber" : "subscribers"}`}
      </button>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          submit("send");
        }}
        kind="change"
        title={`Email ${subscribers} ${subscribers === 1 ? "subscriber" : "subscribers"}?`}
        description="This can't be undone. Send yourself a test first if you haven't."
        confirmLabel="Send now"
      />
    </form>
  );
}
