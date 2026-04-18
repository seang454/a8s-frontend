import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

export type ContactFormFieldKey = "firstName" | "lastName" | "email" | "message";

export type ContactFormValues = Record<ContactFormFieldKey, string>;

export type ContactFieldErrors = Record<ContactFormFieldKey, boolean>;

export type ContactInfoCardModel = {
  key: string;
  title: string;
  description: string;
  detailLines: readonly string[];
  detailIcon: LucideIcon;
  visual: ReactNode;
  delay: number;
};

export type ContactFormMetaItem = {
  key: string;
  title: string;
  value: string;
  Icon: LucideIcon;
};
