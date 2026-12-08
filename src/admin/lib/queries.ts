import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { sdk } from "./sdk";
import type { AbandonedCartListResponse, AbandonedCartResponse } from "./types";

// Every abandoned cart query key starts with this.
const ABANDONED_CARTS = "topojs-abandoned-carts";

export const useAbandonedCarts = (query: {
  q?: string;
  recovered?: boolean;
  limit: number;
  offset: number;
  // "last_activity_at" or "-last_activity_at" (descending).
  order?: string;
}) =>
  useQuery({
    queryKey: [ABANDONED_CARTS, "list", query],
    queryFn: () =>
      sdk.client.fetch<AbandonedCartListResponse>("/admin/abandoned-carts", {
        query: { ...query, q: query.q || undefined },
      }),
    placeholderData: keepPreviousData,
  });

export const abandonedCartDetailQuery = (id: string) => ({
  queryKey: [ABANDONED_CARTS, "detail", id],
  queryFn: () =>
    sdk.client.fetch<AbandonedCartResponse>(`/admin/abandoned-carts/${id}`),
});

export const useAbandonedCart = (
  id: string,
  initialData?: AbandonedCartResponse,
) => useQuery({ ...abandonedCartDetailQuery(id), initialData });
