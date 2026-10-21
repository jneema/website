"use client";

// Blocks submit while any field is invalid: each invalid field shows its inline
// error (via its onInvalid handler) and the first one gets focus.
export function ValidatedForm({
  children,
  ...props
}: React.FormHTMLAttributes<HTMLFormElement>) {
  return (
    <form
      noValidate
      {...props}
      onSubmit={(e) => {
        if (!e.currentTarget.checkValidity()) {
          e.preventDefault();
          const first = e.currentTarget.querySelector<HTMLElement>(":invalid");
          first?.focus();
          first?.scrollIntoView({ block: "center", behavior: "smooth" });
        }
      }}
    >
      {children}
    </form>
  );
}
