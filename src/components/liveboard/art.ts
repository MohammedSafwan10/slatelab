import { createContext } from "react";
import type { Art } from "@/lib/liveboard/types";

/** The looked-up drawings of the lesson on the board. */
export const ArtContext = createContext<Record<string, Art>>({});
