"use client";

import { createContext, useContext } from "react";

/** Screen pixels per world unit under the fitted camera, so a line can be given a width in pixels. */
export const Zoom = createContext(100);

export const useZoom = () => useContext(Zoom);
