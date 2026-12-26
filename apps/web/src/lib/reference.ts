"use client";

import { useQuery } from "@tanstack/react-query";
import { api, unwrap } from "./api/client";

export const useReference = () => useQuery({ queryKey: ["reference"], staleTime: 10 * 60_000, queryFn: () => unwrap(api.GET("/api/v1/reference")) });
