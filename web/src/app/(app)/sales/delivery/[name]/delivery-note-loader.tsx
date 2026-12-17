"use client";

import { DocumentLoader } from "../../../_transaction/document-loader";
import { type DeliveryNoteDoc, DeliveryNoteForm } from "../delivery-note-form";

export function DeliveryNoteLoader({ name }: { name: string }) {
  return (
    <DocumentLoader<DeliveryNoteDoc> doctype="Delivery Note" name={name} back={{ href: "/sales/delivery", label: "Delivery" }}>
      {/* A new `modified` (after a save elsewhere, or a reload) starts the form again from ERPNext's copy. */}
      {(note) => <DeliveryNoteForm key={note.modified} initial={note} />}
    </DocumentLoader>
  );
}
