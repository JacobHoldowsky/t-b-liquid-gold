"use client";

import { useEffect } from "react";
import { useStore } from "./StoreProvider";

/** Empties the cart once the order has gone through. */
export function ClearCart() {
  const { ready, clear } = useStore();
  useEffect(() => {
    if (ready) clear();
  }, [ready, clear]);
  return null;
}
