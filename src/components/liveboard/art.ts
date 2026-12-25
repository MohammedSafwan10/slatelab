import { createContext } from "react";
import type { Art, Photo } from "@/lib/liveboard/types";

/** The looked-up drawings of the lesson on the board. */
export const ArtContext = createContext<Record<string, Art>>({});

/** Its photos, by article name. One that is here replaces the drawing. */
export const PhotoContext = createContext<Record<string, Photo>>({});
