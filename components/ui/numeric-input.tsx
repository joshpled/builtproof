"use client";

import * as React from "react";
import { useState } from "react";
import { Input } from "@/components/ui/input";

/* Number field that doesn't fight the keyboard. A controlled `value={0}`
   input renders a sticky "0" (typing gives "05"/"50", clearing snaps back),
   and re-formatting on every keystroke jumps the cursor. So: while focused
   the field owns its raw text and only the parsed number leaves; while
   blurred it displays `format(value)`. Zero/null show as empty + placeholder.
   Focus selects the content so typing replaces instead of appending. */

const defaultFormat = (value: number | null) =>
  value == null || value === 0 ? "" : String(value);

const defaultParse = (text: string): number | null => {
  if (text.trim() === "") return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
};

export function NumericInput({
  value,
  onValueChange,
  format = defaultFormat,
  parse = defaultParse,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: number | null;
  onValueChange: (value: number | null) => void;
  format?: (value: number | null) => string;
  parse?: (text: string) => number | null;
}) {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  return (
    <Input
      type="number"
      inputMode={props.inputMode ?? "decimal"}
      {...props}
      placeholder={props.placeholder ?? "0"}
      value={focused ? text : format(value)}
      onFocus={(e) => {
        setFocused(true);
        setText(format(value));
        e.currentTarget.select();
      }}
      onChange={(e) => {
        setText(e.target.value);
        onValueChange(parse(e.target.value));
      }}
      onBlur={() => setFocused(false)}
    />
  );
}
