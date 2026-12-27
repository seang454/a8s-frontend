"use client";

import { Fragment, type ReactNode } from "react";
import { useDashboardI18n } from "@/hooks/useDashboardI18n";

/**
 * Translated text for places a hook cannot reach, and for sentences that wrap
 * an element. Khmer orders words differently from English, so a sentence with
 * a bold name in it is one message, not three fragments:
 *
 *   <DashboardText text="Type {0} to confirm" values={[<strong>{name}</strong>]} />
 */
export function DashboardText({
  text,
  values,
}: {
  text: string;
  values?: readonly ReactNode[];
}) {
  const { t } = useDashboardI18n();
  const message = t(text);

  if (!values?.length) return <>{t(message)}</>;

  return (
    <>
      {message.split(/(\{\d+\})/).map((part, position) => {
        const index = /^\{(\d+)\}$/.exec(part)?.[1];
        return (
          <Fragment key={position}>
            {index === undefined ? part : values[Number(index)]}
          </Fragment>
        );
      })}
    </>
  );
}
