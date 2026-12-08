import { defineRouteConfig } from "@medusajs/admin-sdk";
import {
  Container,
  createDataTableColumnHelper,
  createDataTableFilterHelper,
  DataTable,
  type DataTableFilteringState,
  type DataTablePaginationState,
  type DataTableSortingState,
  Heading,
  Text,
  toast,
  useDataTable,
} from "@medusajs/ui";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { AbandonedCartStatusBadge } from "../../components/abandoned-cart-status-badge";
import { useAbandonedCarts } from "../../lib/queries";
import type { AbandonedCart } from "../../lib/types";
import {
  formatAmount,
  formatDate,
  getItemCount,
  getSentReminders,
} from "../../lib/utils";

const PAGE_SIZE = 20;

const columnHelper = createDataTableColumnHelper<AbandonedCart>();
const filterHelper = createDataTableFilterHelper<AbandonedCart>();

const AbandonedCartsPage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [filtering, setFiltering] = useState<DataTableFilteringState>({});
  const [sorting, setSorting] = useState<DataTableSortingState | null>(null);
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const recovered = filtering.recovered_at as string | undefined;
  const { data, isLoading, error } = useAbandonedCarts({
    q: search,
    recovered: recovered ? recovered === "true" : undefined,
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
    order: sorting ? `${sorting.desc ? "-" : ""}${sorting.id}` : undefined,
  });

  useEffect(() => {
    if (error) {
      toast.error(
        t("topojsAbandonedCart.toast.loadFailed", { message: error.message }),
      );
    }
  }, [error, t]);

  const filters = useMemo(
    () => [
      filterHelper.accessor("recovered_at", {
        type: "radio",
        label: t("topojsAbandonedCart.filters.recovered"),
        options: [
          { label: t("topojsAbandonedCart.filters.yes"), value: "true" },
          { label: t("topojsAbandonedCart.filters.no"), value: "false" },
        ],
      }),
    ],
    [t],
  );

  const columns = useMemo(
    () => [
      columnHelper.accessor("email", {
        header: t("topojsAbandonedCart.columns.email"),
        enableSorting: true,
        sortLabel: t("topojsAbandonedCart.columns.email"),
      }),
      columnHelper.display({
        id: "items",
        header: t("topojsAbandonedCart.columns.items"),
        cell: ({ row }) => getItemCount(row.original),
      }),
      columnHelper.display({
        id: "total",
        header: t("topojsAbandonedCart.columns.total"),
        cell: ({ row }) =>
          formatAmount(
            row.original.cart?.total,
            row.original.cart?.currency_code,
            i18n.language,
          ),
      }),
      columnHelper.accessor("last_activity_at", {
        header: t("topojsAbandonedCart.columns.lastActivity"),
        enableSorting: true,
        sortLabel: t("topojsAbandonedCart.columns.lastActivity"),
        cell: ({ getValue }) => formatDate(getValue(), i18n.language),
      }),
      columnHelper.display({
        id: "reminders",
        header: t("topojsAbandonedCart.columns.reminders"),
        cell: ({ row }) => getSentReminders(row.original),
      }),
      columnHelper.display({
        id: "status",
        header: t("topojsAbandonedCart.columns.status"),
        cell: ({ row }) => (
          <AbandonedCartStatusBadge abandonedCart={row.original} />
        ),
      }),
    ],
    [i18n.language, t],
  );

  const table = useDataTable({
    columns,
    filters,
    data: data?.abandoned_carts ?? [],
    getRowId: (abandonedCart) => abandonedCart.id,
    rowCount: data?.count ?? 0,
    isLoading,
    // @medusajs/ui 4.3 hands over the table row here, not the record its types promise.
    onRowClick: (_, row) =>
      navigate((row as unknown as { original: AbandonedCart }).original.id),
    search: { state: search, onSearchChange: setSearch },
    filtering: { state: filtering, onFilteringChange: setFiltering },
    sorting: { state: sorting, onSortingChange: setSorting },
    pagination: { state: pagination, onPaginationChange: setPagination },
  });

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <Heading level="h1">{t("topojsAbandonedCart.title")}</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsAbandonedCart.subtitle")}
          </Text>
        </div>
      </div>
      <DataTable instance={table}>
        <DataTable.Toolbar className="flex items-center justify-between gap-x-2">
          <DataTable.FilterMenu />
          <div className="flex items-center gap-x-2">
            <DataTable.Search placeholder={t("topojsAbandonedCart.search")} />
            <DataTable.SortingMenu />
          </div>
        </DataTable.Toolbar>
        <DataTable.Table
          emptyState={{
            empty: { heading: t("topojsAbandonedCart.empty") },
            filtered: { heading: t("topojsAbandonedCart.noResults") },
          }}
        />
        <DataTable.Pagination />
      </DataTable>
    </Container>
  );
};

export const config = defineRouteConfig({
  label: "topojsAbandonedCart.menu",
  translationNs: "translation",
  // Under Orders, next to Drafts.
  nested: "/orders",
});

export default AbandonedCartsPage;
