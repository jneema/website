"use client";

import { IoTrashOutline } from "react-icons/io5";
import { removeProduct } from "../actions";
import { ConfirmAction } from "./Dialog";
import { buttonClass } from "./ui";

export function DeleteButton({ slug, name }: { slug: string; name: string }) {
  return (
    <ConfirmAction
      action={removeProduct}
      fields={{ slug }}
      className={buttonClass.danger}
      confirm={{
        kind: "delete",
        title: `Delete “${name}”?`,
        description:
          "It will be removed from the store for good. Past orders keep their details. To take it down for a while, untick “Show in store” instead.",
        confirmLabel: "Delete product",
      }}
    >
      <IoTrashOutline className="h-4 w-4" aria-hidden /> Delete
    </ConfirmAction>
  );
}
